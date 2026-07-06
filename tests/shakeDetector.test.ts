import { describe, it, expect } from "vitest";
import { sampleEnergy, createShakeAccumulator } from "../src/lib/shakeDetector";

describe("sampleEnergy", () => {
  it("is ~0 for a still phone (gravity only)", () => {
    expect(sampleEnergy({ x: 0, y: 0, z: 9.8 })).toBeCloseTo(0, 1);
  });
  it("is large for a hard shake", () => {
    expect(sampleEnergy({ x: 20, y: 0, z: 9.8 })).toBeGreaterThan(10);
  });
});
describe("createShakeAccumulator", () => {
  it("accumulates on shakes and decays when still", () => {
    const acc = createShakeAccumulator({ decay: 0.5 });
    acc.push({ x: 30, y: 0, z: 9.8 });
    const hi = acc.energy;
    expect(hi).toBeGreaterThan(0);
    acc.push({ x: 0, y: 0, z: 9.8 }); // still → decays
    expect(acc.energy).toBeLessThan(hi);
  });
  it("reset zeroes energy", () => {
    const acc = createShakeAccumulator();
    acc.push({ x: 30, y: 0, z: 9.8 });
    acc.reset();
    expect(acc.energy).toBe(0);
  });
});
