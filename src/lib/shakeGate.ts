// src/lib/shakeGate.ts — requires the user to shake *hard* for a stretch of
// time before a reveal is allowed, on top of the existing energy+tilt gate
// (emitGate.ts). Pure/testable: no DOM, no timers — callers feed in energy
// readings and a monotonic clock (performance.now()).

export const MIN_SHAKE_MS = 3000;
export const MAX_SHAKE_MS = 6000;

// Energy fraction (of EMIT_THRESHOLD) counted as "shaking hard" — matches the
// clack-sound threshold in main.ts so audio feedback and progress agree.
export const HARD_SHAKE_FRACTION = 0.3;

// Caps how much of a single update() gap can count as hard-shake time, so a
// single strong sample followed by an idle stretch (e.g. sparse fallback taps)
// can't "coast" its way to ready — the user has to keep actively shaking.
const MAX_SAMPLE_GAP_MS = 150;

/** Pick a random required duration in the 3-6s window (per shake round). */
export function randomShakeDuration(rand: () => number = Math.random): number {
  return MIN_SHAKE_MS + rand() * (MAX_SHAKE_MS - MIN_SHAKE_MS);
}

export function createHardShakeTimer(requiredMs: number, hardFraction: number = HARD_SHAKE_FRACTION) {
  let accumulatedMs = 0;
  let lastNow: number | null = null;

  return {
    /** Feed the latest energy reading + a monotonic timestamp (ms). */
    update(energy: number, threshold: number, now: number): { elapsedMs: number; ready: boolean } {
      if (lastNow !== null) {
        const dt = Math.min(MAX_SAMPLE_GAP_MS, Math.max(0, now - lastNow));
        if (energy >= threshold * hardFraction) accumulatedMs += dt;
      }
      lastNow = now;
      return { elapsedMs: accumulatedMs, ready: accumulatedMs >= requiredMs };
    },
    get elapsedMs(): number { return accumulatedMs; },
    get requiredMs(): number { return requiredMs; },
    reset(): void { accumulatedMs = 0; lastNow = null; },
  };
}
