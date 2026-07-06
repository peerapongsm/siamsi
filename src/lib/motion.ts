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

export function onMotion(cb: (s: AccelSample) => void): () => void {
  const handler = (e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity;
    if (a && a.x != null && a.y != null && a.z != null) cb({ x: a.x, y: a.y, z: a.z });
  };
  window.addEventListener("devicemotion", handler);
  return () => window.removeEventListener("devicemotion", handler);
}
