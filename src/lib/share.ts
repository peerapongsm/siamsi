import type { Fortune } from "../data/fortunes";
export function shareTitle(f: Fortune): string {
  return `เซียมซีใบที่ ${f.no} · เกรด${f.grade}`;
}
export function shareBody(f: Fortune): string {
  return f.verse.join("\n");
}
