import { describe, it, expect } from "vitest";
import { shareTitle, shareBody } from "../src/lib/share";
import { getFortune } from "../src/lib/fortune";

describe("share formatting", () => {
  const f = getFortune(1);
  it("title has number + grade", () => {
    expect(shareTitle(f)).toBe(`เซียมซีใบที่ 1 · เกรด${f.grade}`);
  });
  it("body is the 4-line verse", () => {
    expect(shareBody(f).split("\n")).toHaveLength(4);
  });
});
