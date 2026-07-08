import { describe, it, expect } from "vitest";
import { randomShakeDuration, createHardShakeTimer, MIN_SHAKE_MS, MAX_SHAKE_MS } from "../src/lib/shakeGate";

const threshold = 40;

describe("randomShakeDuration", () => {
  it("stays within the 3-6s window", () => {
    expect(randomShakeDuration(() => 0)).toBe(MIN_SHAKE_MS);
    expect(randomShakeDuration(() => 1)).toBe(MAX_SHAKE_MS);
    expect(randomShakeDuration(() => 0.5)).toBeCloseTo((MIN_SHAKE_MS + MAX_SHAKE_MS) / 2);
  });
});

describe("createHardShakeTimer", () => {
  it("is not ready until required hard-shake time accumulates", () => {
    const timer = createHardShakeTimer(1000);
    let now = 0;
    expect(timer.update(threshold, threshold, now).ready).toBe(false); // first call just anchors the clock
    // step in small (sub-cap) increments to mimic frequent motion samples
    let res = { elapsedMs: 0, ready: false };
    for (let i = 0; i < 5; i++) {
      now += 100;
      res = timer.update(threshold, threshold, now);
    }
    expect(res.elapsedMs).toBeCloseTo(500, 0);
    expect(res.ready).toBe(false);
    for (let i = 0; i < 6; i++) {
      now += 100;
      res = timer.update(threshold, threshold, now);
    }
    expect(res.ready).toBe(true);
  });

  it("does not accumulate time while energy is below the hard-shake fraction", () => {
    const timer = createHardShakeTimer(1000);
    timer.update(0, threshold, 0);
    const res = timer.update(0, threshold, 5000); // weak "shaking" the whole time
    expect(res.elapsedMs).toBe(0);
    expect(res.ready).toBe(false);
  });

  it("caps credit from a single large gap so sparse events can't idle their way to ready", () => {
    const timer = createHardShakeTimer(1000);
    timer.update(threshold, threshold, 0);
    const res = timer.update(threshold, threshold, 10000); // one huge gap between events
    expect(res.elapsedMs).toBeLessThan(1000);
  });

  it("reset zeroes accumulated time", () => {
    const timer = createHardShakeTimer(1000);
    timer.update(threshold, threshold, 0);
    timer.update(threshold, threshold, 2000);
    timer.reset();
    const res = timer.update(threshold, threshold, 2000);
    expect(res.elapsedMs).toBe(0);
  });
});
