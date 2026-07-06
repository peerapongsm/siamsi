import { describe, it, expect } from "vitest";
import { tiltDeg, isPourAngle, shouldEmit } from "../src/lib/emitGate";

const flat = { x: 0, y: 0, z: 9.8 };      // upright, ~0° tilt
const poured = { x: 0, y: 9.8, z: 0 };    // tipped 90°

describe("tiltDeg / isPourAngle", () => {
  it("flat phone ~0°, tipped phone ~90°", () => {
    expect(tiltDeg(flat)).toBeLessThan(10);
    expect(tiltDeg(poured)).toBeGreaterThan(80);
  });
  it("pour angle requires enough tilt", () => {
    expect(isPourAngle(flat)).toBe(false);
    expect(isPourAngle(poured)).toBe(true);
  });
});
describe("shouldEmit", () => {
  it("emits only when energy over threshold AND tilted to pour", () => {
    expect(shouldEmit(100, poured)).toBe(true);   // energy + tilt
    expect(shouldEmit(100, flat)).toBe(false);    // energy but no tilt
    expect(shouldEmit(5, poured)).toBe(false);    // tilt but no energy
  });
});
