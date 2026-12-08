/**
 * Session phone link.
 *
 * Inside the workspace sandbox the preview URL is token-protected, so phones
 * cannot open it directly. When enabled, the server boots a Cloudflare quick
 * tunnel to itself and publishes the public URL (plus a QR code) through
 * /api/tunnel. The link is temporary and changes on every restart — the in-app
 * UI says so and points at the permanent deployment guide.
 *
 * Never runs on serverless hosts: it is gated to the sandbox env or an explicit
 * ASCEND_PUBLIC_LINK=on.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export type TunnelStatus = "disabled" | "starting" | "ready" | "error" | "stopped";

export type TunnelInfo = {
  status: TunnelStatus;
  url: string | null;
  message: string;
  startedAt: string | null;
  updatedAt: string;
};

type TunnelGlobal = typeof globalThis & {
  __ascendTunnel?: TunnelInfo;
  __ascendTunnelProcess?: ChildProcess | null;
  __ascendTunnelBooted?: boolean;
};

const g = globalThis as TunnelGlobal;

function setInfo(patch: Partial<TunnelInfo>): void {
  const current = g.__ascendTunnel ?? {
    status: "disabled" as TunnelStatus,
    url: null,
    message: "Phone link is off.",
    startedAt: null,
    updatedAt: new Date().toISOString(),
  };
  g.__ascendTunnel = { ...current, ...patch, updatedAt: new Date().toISOString() };
}

export function getTunnelInfo(): TunnelInfo {
  return (
    g.__ascendTunnel ?? {
      status: "disabled",
      url: null,
      message: "Phone link is off.",
      startedAt: null,
      updatedAt: new Date().toISOString(),
    }
  );
}

export function tunnelEnabled(): boolean {
  const flag = (process.env.ASCEND_PUBLIC_LINK ?? "").toLowerCase();
  if (flag === "off" || flag === "false" || flag === "0") return false;
  if (flag === "on" || flag === "true" || flag === "1") return true;
  return process.env.E2B_SANDBOX === "true";
}

function binaryCandidates(): string[] {
  const name = "cloudflared";
  return [
    path.join(process.cwd(), "node_modules", ".cache", "ascend", name),
    path.join(tmpdir(), "ascend", name),
  ];
}

async function ensureBinary(): Promise<string> {
  for (const candidate of binaryCandidates()) {
    if (existsSync(candidate) && statSync(candidate).size > 1_000_000) return candidate;
  }

  const arch = process.arch === "arm64" ? "arm64" : "amd64";
  const url = `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${arch}`;
  setInfo({ status: "starting", message: "Downloading the tunnel helper…" });

  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) throw new Error(`Download failed (${response.status})`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength < 1_000_000) throw new Error("Downloaded helper looks incomplete");

  let lastError: unknown = null;
  for (const candidate of binaryCandidates()) {
    try {
      mkdirSync(path.dirname(candidate), { recursive: true });
      writeFileSync(candidate, bytes);
      chmodSync(candidate, 0o755);
      return candidate;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Could not store tunnel helper");
}

async function waitUntilReachable(url: string, port: string): Promise<boolean> {
  // The public hostname usually needs 10–30s before it routes to us.
  for (let attempt = 0; attempt < 45; attempt += 1) {
    try {
      const local = await fetch(`http://127.0.0.1:${port}/api/health`, { cache: "no-store" });
      if (local.ok) {
        const response = await fetch(`${url}/api/health`, { cache: "no-store" });
        if (response.ok) return true;
      }
    } catch {
      // keep waiting
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  return false;
}

function killChild(): void {
  const child = g.__ascendTunnelProcess;
  if (child && !child.killed) {
    try {
      child.kill("SIGTERM");
    } catch {
      // ignore
    }
  }
  g.__ascendTunnelProcess = null;
}

async function launch(binary: string, port: string, attempt: number): Promise<void> {
  setInfo({
    status: "starting",
    url: null,
    message: attempt > 1 ? `Reconnecting phone link (try ${attempt})…` : "Opening your phone link…",
    startedAt: new Date().toISOString(),
  });

  const child = spawn(
    binary,
    ["tunnel", "--url", `http://127.0.0.1:${port}`, "--no-autoupdate", "--edge-ip-version", "auto"],
    { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, TUNNEL_METRICS: "127.0.0.1:0" } },
  );
  g.__ascendTunnelProcess = child;

  let announced = false;
  const onData = (chunk: Buffer) => {
    if (announced) return;
    const match = chunk.toString().match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (!match) return;
    announced = true;
    const url = match[0];
    setInfo({ status: "starting", url, message: "Link created — waiting for it to go live…" });
    void waitUntilReachable(url, port).then((reachable) => {
      if (g.__ascendTunnelProcess !== child) return;
      setInfo(
        reachable
          ? { status: "ready", url, message: "Live — scan or open on your phone." }
          : { status: "ready", url, message: "Link created. If it does not open yet, give it a few seconds." },
      );
    });
  };
  child.stdout?.on("data", onData);
  child.stderr?.on("data", onData);

  child.on("exit", (code) => {
    if (g.__ascendTunnelProcess !== child) return;
    g.__ascendTunnelProcess = null;
    if (attempt < 4) {
      setInfo({ status: "starting", url: null, message: "Phone link dropped — reopening…" });
      setTimeout(() => void launch(binary, port, attempt + 1), 4000 * attempt);
    } else {
      setInfo({
        status: "stopped",
        url: null,
        message: `Phone link stopped (exit ${code ?? "?"}). Restart the app to get a new one.`,
      });
    }
  });
}

export async function startTunnel(): Promise<void> {
  if (g.__ascendTunnelBooted) return;
  g.__ascendTunnelBooted = true;

  if (!tunnelEnabled()) {
    setInfo({ status: "disabled", message: "Phone link is off for this deployment." });
    return;
  }

  const port = process.env.PORT ?? "3000";

  const cleanup = () => killChild();
  process.once("exit", cleanup);
  process.once("SIGINT", () => {
    cleanup();
    process.exit(0);
  });
  process.once("SIGTERM", () => {
    cleanup();
    process.exit(0);
  });

  try {
    const binary = await ensureBinary();
    await launch(binary, port, 1);
  } catch (error) {
    setInfo({
      status: "error",
      url: null,
      message:
        error instanceof Error
          ? `Could not open a phone link: ${error.message}`
          : "Could not open a phone link.",
    });
  }
}
