import type { AccelSample } from "./shakeDetector";

export const EMIT_THRESHOLD = 40;  // tune on real hardware
export const MIN_TILT_DEG = 30;

export function tiltDeg(s: AccelSample): number {
  const mag = Math.hypot(s.x, s.y, s.z) || 1;
  // angle between the gravity vector and the phone's vertical (z) axis
  return (Math.acos(Math.min(1, Math.abs(s.z) / mag)) * 180) / Math.PI;
}

export function isPourAngle(s: AccelSample, minTiltDeg: number = MIN_TILT_DEG): boolean {
  return tiltDeg(s) >= minTiltDeg;
}

export function shouldEmit(
  energy: number, s: AccelSample,
  opts?: { threshold?: number; minTiltDeg?: number },
): boolean {
  const threshold = opts?.threshold ?? EMIT_THRESHOLD;
  return energy >= threshold && isPourAngle(s, opts?.minTiltDeg ?? MIN_TILT_DEG);
}
