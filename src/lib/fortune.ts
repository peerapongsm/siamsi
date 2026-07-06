import { FORTUNES, type Fortune } from "../data/fortunes";

export type RNG = () => number;

export function drawStick(rng: RNG): number {
  return 1 + Math.floor(rng() * 28);
}

export function getFortune(no: number): Fortune {
  const f = FORTUNES.find((x) => x.no === no);
  if (!f) throw new Error(`no fortune #${no}`);
  return f;
}
