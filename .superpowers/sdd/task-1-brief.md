### Task 1: Scaffold project + fortune data type + integrity test

Scaffold the Vite+TS+vitest project and lock the `Fortune` data shape with an integrity test that will gate the 28-fortune authoring in Task 2. Ship a small seed of fortunes (3) so the test is real and green now; Task 2 grows it to 28.

**Files:**
- Create: `project-43-siamsi/package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/style.css` (stub), `src/main.ts` (stub), `.github/workflows/deploy.yml`, `public/CNAME`
- Create: `src/data/fortunes.ts` (type + 3 seed entries)
- Test: `tests/fortunes-data.test.ts`

**Interfaces:**
- Produces: `type Grade = "บน" | "กลาง" | "ล่าง"`; `type Fortune = { no: number; grade: Grade; verse: [string, string, string, string]; luck: string; love: string; health: string; work: string; advice: string }`; `export const FORTUNES: Fortune[]`.

- [ ] **Step 1: Scaffold tooling**

Create `project-43-siamsi/` mirroring `project-42-ads` config. `package.json`:
```json
{
  "name": "project-43-siamsi",
  "version": "1.0.0",
  "type": "module",
  "scripts": { "dev": "vite", "build": "tsc --noEmit && vite build", "preview": "vite preview", "test": "vitest run" },
  "devDependencies": { "@types/node": "^26.0.1", "jsdom": "^29.1.1", "typescript": "^6.0.3", "vite": "^8.1.3", "vitest": "^4.1.9" }
}
```
`tsconfig.json` with `"types": ["vite/client", "node"]`, `"lib": ["ES2022", "DOM", "DOM.Iterable"]`, `"strict": true`. `vite.config.ts` with `test: { environment: "jsdom" }`. `public/CNAME` = `siamsi.peerapongsm.dev`. `.github/workflows/deploy.yml` = copy the ads repo's Pages workflow (build → upload-pages-artifact → deploy-pages, branch `main`, `workflow_dispatch` enabled). `index.html` minimal skeleton with `<div id="app"></div>` + the umami snippet (memory standard). Run `npm install`.

- [ ] **Step 2: Write the failing integrity test**

```ts
// tests/fortunes-data.test.ts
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
```
(Note: Task 2 adds the "exactly 28 + unique 1–28" assertions once authoring is complete.)

- [ ] **Step 3: Run test — expect fail**

Run: `npx vitest run tests/fortunes-data.test.ts`
Expected: FAIL — module `../src/data/fortunes` missing.

- [ ] **Step 4: Create the type + 3 seed fortunes**

```ts
// src/data/fortunes.ts
export type Grade = "บน" | "กลาง" | "ล่าง";
export type Fortune = {
  no: number;
  grade: Grade;
  verse: [string, string, string, string];
  luck: string; love: string; health: string; work: string; advice: string;
};

// Original writing in traditional เซียมซี register. Grown to 28 in Task 2.
export const FORTUNES: Fortune[] = [
  { no: 1, grade: "บน",
    verse: ["ฟ้าเปิดทางสว่างนำ", "ลมว่าวพัดใบเรือกล้า", "ผู้มีเพียรย่อมถึงฝั่ง", "ความหวังเก่ากลับคืนมา"],
    luck: "การเงินคลี่คลาย มีลาภเล็กจากผู้ใหญ่", love: "คนโสดมีเกณฑ์พบคนถูกใจ คู่ครองเข้าใจกันมากขึ้น",
    health: "แข็งแรงดี แต่อย่าตรากตรำจนลืมพัก", work: "งานที่ค้างจะสำเร็จ มีคนช่วยเหลือ",
    advice: "ตั้งใจทำสิ่งที่ค้างไว้ให้จบ ความดีเก่าจะส่งผล" },
  { no: 2, grade: "กลาง",
    verse: ["เมฆบางบังแสงจันทร์", "คลื่นลมยังไม่สงบ", "รอจังหวะน้ำขึ้นก่อน", "ค่อยออกเรือจึงพบชัย"],
    luck: "รายรับรายจ่ายพอกัน อย่าเพิ่งลงทุนใหญ่", love: "ยังต้องอดทนและรับฟังกันให้มากขึ้น",
    health: "ระวังการกินและการพักผ่อน", work: "งานติดขัดเล็กน้อย ค่อยเป็นค่อยไป",
    advice: "อดทนรอจังหวะ อย่าใจร้อนตัดสินใจ" },
  { no: 3, grade: "ล่าง",
    verse: ["ทางข้างหน้ามืดครึ้ม", "ต้นไม้ใหญ่ล้มขวางทาง", "อย่าฝืนเดินในเวลาค่ำ", "รอรุ่งสางแสงจึงมี"],
    luck: "ระวังรายจ่ายไม่คาดคิด เก็บออมไว้ก่อน", love: "อาจมีปากเสียง ใจเย็นและให้อภัย",
    health: "พักผ่อนให้พอ อย่าละเลยสัญญาณเตือน", work: "อุปสรรคมาก อย่าเพิ่งเปลี่ยนแปลงใหญ่",
    advice: "ตั้งสติ ทำใจให้สงบ แล้วเรื่องร้ายจะผ่านไป" },
];
```

- [ ] **Step 5: Run test — expect pass**

Run: `npx vitest run tests/fortunes-data.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
cd project-43-siamsi && git init && git add -A
git commit -m "chore: scaffold siamsi (Vite+TS+vitest) + Fortune type + 3 seed fortunes + integrity test"
```

---

