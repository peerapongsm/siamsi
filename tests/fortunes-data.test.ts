import { describe, it, expect } from "vitest";
import { FORTUNES, type Fortune } from "../src/data/fortunes";

const GRADES = ["บน", "กลาง", "ล่าง"];
const nonEmpty = (s: string) => typeof s === "string" && s.trim().length > 0;

describe("FORTUNES data integrity", () => {
  it("every entry is complete and well-formed", () => {
    for (const f of FORTUNES) {
      expect(GRADES).toContain(f.grade);
      expect(f.verse).toHaveLength(4);
      f.verse.forEach((line) => expect(nonEmpty(line)).toBe(true));
      (["luck", "love", "health", "work", "advice"] as (keyof Fortune)[]).forEach((k) =>
        expect(nonEmpty(f[k] as string), `${k} of #${f.no}`).toBe(true));
    }
  });
  it("has no lucky-number / lottery leakage in any text field", () => {
    // guardrail: no explicit 2-3 digit "lucky number" patterns
    const bad = /เลข(เด็ด|มงคล)|หวย|งวดนี้|\b\d{2,3}\b/;
    for (const f of FORTUNES) {
      const blob = [f.verse.join(" "), f.luck, f.love, f.health, f.work, f.advice].join(" ");
      expect(bad.test(blob), `lottery/number leak in #${f.no}`).toBe(false);
    }
  });
});
