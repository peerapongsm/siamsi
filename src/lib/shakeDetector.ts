export type AccelSample = { x: number; y: number; z: number };
export const GRAVITY = 9.8; // baseline removed so a still phone reads ~0 energy

export function sampleEnergy(s: AccelSample): number {
  const mag = Math.hypot(s.x, s.y, s.z);
  return Math.max(0, Math.abs(mag - GRAVITY));
}

export function createShakeAccumulator(opts?: { decay?: number }) {
  const decay = opts?.decay ?? 0.85;
  let energy = 0;
  return {
    push(s: AccelSample): number { energy = energy * decay + sampleEnergy(s); return energy; },
    get energy(): number { return energy; },
    reset(): void { energy = 0; },
  };
}
