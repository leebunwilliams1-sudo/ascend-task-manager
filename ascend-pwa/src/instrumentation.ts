export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startTunnel } = await import("./lib/tunnel");
  // Fire and forget: the app must never wait on the phone link.
  void startTunnel();
}
