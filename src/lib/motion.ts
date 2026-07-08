// src/lib/motion.ts
import type { AccelSample } from "./shakeDetector";

type DME = typeof DeviceMotionEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

export async function requestMotion(): Promise<"granted" | "denied" | "unsupported"> {
  if (typeof DeviceMotionEvent === "undefined") return "unsupported";
  const dme = DeviceMotionEvent as DME;
  if (typeof dme.requestPermission === "function") {
    try { return await dme.requestPermission(); } catch { return "denied"; }
  }
  return "granted";
}

/** Heuristic: is this a touch/mobile device (the kind that actually carries a gyro/accelerometer)? */
export function isMobileDevice(): boolean {
  const ua = navigator.userAgent || "";
  if (/Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua)) return true;
  return matchMedia("(pointer: coarse)").matches && navigator.maxTouchPoints > 0;
}

export function onMotion(cb: (s: AccelSample) => void): () => void {
  const handler = (e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity ?? e.acceleration;
    if (!a) return;
    const { x, y, z } = a;
    // Headless/emulated browsers (and some devices' very first event) fire a
    // devicemotion event with every axis null — that's not a real reading, so
    // don't let it count as "motion is working": accepting it would silently
    // swallow a genuinely absent sensor and strand the user on the shake
    // screen forever. Only reject when *all three* axes are null — some real
    // devices only ever fill in a couple of axes, and those should still count.
    if (x == null && y == null && z == null) return;
    cb({ x: x ?? 0, y: y ?? 0, z: z ?? 0 });
  };
  window.addEventListener("devicemotion", handler);
  return () => window.removeEventListener("devicemotion", handler);
}
