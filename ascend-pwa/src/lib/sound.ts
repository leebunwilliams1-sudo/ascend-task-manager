"use client";

type Cue = "complete" | "levelup" | "unlock" | "click" | "error" | "bonus";

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (context) return context;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor();
  return context;
}

function note(
  ctx: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  gainValue: number,
  type: OscillatorType = "sine",
) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + start);
  gain.gain.setValueAtTime(0, ctx.currentTime + start);
  gain.gain.linearRampToValueAtTime(gainValue, ctx.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(ctx.currentTime + start);
  oscillator.stop(ctx.currentTime + start + duration + 0.02);
}

export function playCue(cue: Cue, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();

    switch (cue) {
      case "complete":
        note(ctx, 659.25, 0, 0.16, 0.05, "triangle");
        note(ctx, 987.77, 0.07, 0.2, 0.04, "triangle");
        break;
      case "unlock":
        note(ctx, 783.99, 0, 0.14, 0.045, "sine");
        note(ctx, 1174.66, 0.1, 0.24, 0.04, "sine");
        break;
      case "levelup":
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
          note(ctx, freq, index * 0.11, 0.32, 0.05, "triangle");
        });
        break;
      case "bonus":
        note(ctx, 880, 0, 0.16, 0.045, "triangle");
        note(ctx, 1318.51, 0.12, 0.26, 0.04, "triangle");
        break;
      case "error":
        note(ctx, 196, 0, 0.2, 0.04, "sawtooth");
        break;
      default:
        note(ctx, 440, 0, 0.06, 0.025, "sine");
    }
  } catch {
    // Audio is a nice-to-have; never break the UI over it.
  }
}
