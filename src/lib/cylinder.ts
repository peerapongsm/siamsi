// src/lib/cylinder.ts — thin DOM draw functions for the เซียมซี cylinder visual.
// No hidden state: callers own the element and pass in whatever energy/state they have.
// main.ts wires these into the existing shake-sample callback and the reveal moment.

export const STICK_COUNT = 7;

/** Populate #cylinder with its bamboo-stick (ติ้ว) children. Call once at startup. */
export function mountCylinder(el: HTMLElement): void {
  const sticks = Array.from({ length: STICK_COUNT }, (_, i) => {
    const stick = document.createElement("div");
    stick.className = "stick";
    stick.style.setProperty("--i", String(i));
    return stick;
  });
  el.replaceChildren(...sticks);
}

/** Drive the jostle amount from the shake accumulator's energy (0..threshold -> 0..1). */
export function setCylinderEnergy(el: HTMLElement, energy: number, threshold: number): void {
  const t = Math.max(0, Math.min(1, energy / threshold));
  el.style.setProperty("--energy", t.toFixed(3));
}

/** Play the "one stick slides up and out" reveal animation. Safe to call repeatedly. */
export function triggerCylinderEmit(el: HTMLElement): void {
  el.classList.remove("cylinder--emit");
  void el.offsetWidth; // force reflow so re-adding the class restarts the animation
  el.classList.add("cylinder--emit");
}

/** Clear the reveal animation's end state. Call at the start of each new shake round
 * so the emitted stick returns to normal jostling instead of staying flown-away. */
export function resetCylinderEmit(el: HTMLElement): void {
  el.classList.remove("cylinder--emit");
}
