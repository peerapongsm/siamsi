import { describe, it, expect } from "vitest";
import { drawStick, getFortune } from "../src/lib/fortune";

const seq = (xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };

describe("drawStick", () => {
  it("maps rng 0..1 to 1..28 uniformly", () => {
    expect(drawStick(seq([0]))).toBe(1);
    expect(drawStick(seq([0.9999]))).toBe(28);
    expect(drawStick(seq([0.5]))).toBe(15);
  });
  it("never returns out of range across many draws", () => {
    for (let i = 0; i < 1000; i++) {
      const n = drawStick(() => i / 1000);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(28);
    }
  });
});
describe("getFortune", () => {
  it("returns the matching fortune", () => { expect(getFortune(3).no).toBe(3); });
  it("throws on out-of-range", () => { expect(() => getFortune(0)).toThrow(); expect(() => getFortune(29)).toThrow(); });
});
