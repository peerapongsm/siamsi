// src/main.ts — 3-screen state machine wiring the pure logic (Tasks 3-7) into the live app.
import type { AccelSample } from "./lib/shakeDetector";
import { createShakeAccumulator } from "./lib/shakeDetector";
import { shouldEmit, EMIT_THRESHOLD } from "./lib/emitGate";
import { randomShakeDuration, createHardShakeTimer } from "./lib/shakeGate";
import { drawStick, getFortune } from "./lib/fortune";
import type { Fortune } from "./data/fortunes";
import { shareTitle, shareBody } from "./lib/share";
import { SoundEngine, loadSoundPref, saveSoundPref } from "./lib/sound";
import { requestMotion, onMotion, isMobileDevice } from "./lib/motion";
import { mountCylinder, setCylinderEnergy, triggerCylinderEmit, resetCylinderEmit } from "./lib/cylinder";

const SEEN_KEY = "siamsi:seen";
const LAST_KEY = "siamsi:last";

// Synthetic accel shapes for the desktop fallback: a pour-tilt sample (z≈0 so
// isPourAngle() reads true) with enough magnitude that repeated pushes cross
// EMIT_THRESHOLD through the SAME accumulator + shouldEmit() used by real motion.
const MASH_SAMPLE: AccelSample = { x: 0, y: 29.8, z: 0 }; // ~20 energy/push — a few taps to emit
const MOUSE_SAMPLE: AccelSample = { x: 0, y: 17.8, z: 0 }; // ~8 energy/push — several moves to emit
const CLACK_FRACTION = 0.3; // "strong enough" to click during the shake phase
const EMIT_ANIMATION_MS = 600; // matches the .cylinder--emit CSS animation duration
// Desktop browsers (incl. headless Chrome) expose a DeviceMotionEvent constructor even with
// no accelerometer hardware, so requestMotion() reports "granted" but no devicemotion event
// ever fires. Give real sensors this long to prove themselves before auto-switching to the
// mash/mouse/spacebar fallback so desktop users are never stuck on the shake screen.
const MOTION_TIMEOUT_MS = 5000;

function $<T extends HTMLElement>(sel: string): T {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing element ${sel}`);
  return el;
}

const screenIntention = $<HTMLElement>("#screen-intention");
const screenShake = $<HTMLElement>("#screen-shake");
const screenSlip = $<HTMLElement>("#screen-slip");

const disclaimer = $<HTMLElement>("#disclaimer");
const btnDisclaimerOk = $<HTMLButtonElement>("#btn-disclaimer-ok");
const btnStart = $<HTMLButtonElement>("#btn-start");

const shakeMotion = $<HTMLElement>("#shake-motion");
const shakeFallback = $<HTMLElement>("#shake-fallback");
const shakeInstant = $<HTMLElement>("#shake-instant");
const btnMash = $<HTMLButtonElement>("#btn-mash");
const btnDrawInstant = $<HTMLButtonElement>("#btn-draw-instant");
const shakeDenied = $<HTMLElement>("#shake-denied");
const btnRetryMotion = $<HTMLButtonElement>("#btn-retry-motion");
const shakeProgress = $<HTMLElement>("#shake-progress");
const shakeProgressFill = $<HTMLElement>("#shake-progress-fill");
const shakeProgressHint = $<HTMLElement>("#shake-progress-hint");

const cylinderEl = $<HTMLElement>("#cylinder");
mountCylinder(cylinderEl);

const slipEl = $<HTMLElement>("#slip");
const againNote = $<HTMLElement>("#again-note");
const btnShare = $<HTMLButtonElement>("#btn-share");
const btnAgain = $<HTMLButtonElement>("#btn-again");

const btnSound = $<HTMLButtonElement>("#btn-sound");

const sound = new SoundEngine();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Mobile devices must use real gyro/accelerometer shaking — the tap/mouse/spacebar
// fallback below only ever applies to desktop, where there's no motion hardware to use.
const isMobile = isMobileDevice();

let currentFortune: Fortune | null = null;
let motionGranted = false;
let stopShakePhase: (() => void) | null = null;
let againArmed = false;

function show(el: HTMLElement): void { el.classList.remove("hidden"); }
function hide(el: HTMLElement): void { el.classList.add("hidden"); }

// --- disclaimer (first visit) ---
function initDisclaimer(): void {
  if (localStorage.getItem(SEEN_KEY) === "1") {
    hide(disclaimer);
  } else {
    show(disclaimer);
    localStorage.setItem(SEEN_KEY, "1");
  }
}
btnDisclaimerOk.addEventListener("click", () => hide(disclaimer));

// --- slip rendering (DOM built directly — no innerHTML, even though FORTUNES is static/trusted) ---
function readingRow(label: string, value: string): HTMLParagraphElement {
  const p = document.createElement("p");
  const strong = document.createElement("strong");
  strong.textContent = label;
  p.append(strong, ` ${value}`);
  return p;
}

function renderSlip(f: Fortune): void {
  currentFortune = f;
  slipEl.replaceChildren();

  const no = document.createElement("p");
  no.className = "slip-no";
  no.textContent = `ใบที่ ${f.no} · เกรด${f.grade}`;
  slipEl.append(no);

  const verse = document.createElement("p");
  verse.className = "slip-verse";
  f.verse.forEach((line, i) => {
    if (i > 0) verse.append(document.createElement("br"));
    verse.append(document.createTextNode(line));
  });
  slipEl.append(verse);

  slipEl.append(
    readingRow("โชคลาภ", f.luck),
    readingRow("ความรัก", f.love),
    readingRow("สุขภาพ", f.health),
    readingRow("การงาน", f.work),
    readingRow("คำแนะนำ", f.advice),
  );
}

function reveal(no: number): void {
  stopShakePhase?.();
  stopShakePhase = null;
  const f = getFortune(no);
  triggerCylinderEmit(cylinderEl);
  renderSlip(f);
  localStorage.setItem(LAST_KEY, String(no));
  sound.chime();
  // give the "one stick slides up and out" animation a beat to play before swapping
  // screens — skipped when the user has requested reduced motion.
  window.setTimeout(() => {
    hide(screenShake);
    show(screenSlip);
  }, reducedMotion ? 0 : EMIT_ANIMATION_MS);
}

// --- shake phase (shared by real motion + desktop fallback) ---
// The energy+tilt gate (emitGate.ts) alone can fire off a single strong burst,
// so a hard-shake timer (shakeGate.ts) additionally requires a randomized
// 3-6s stretch of "shaking hard" (see HARD_SHAKE_FRACTION) before a reveal
// is allowed — the last qualifying sample is still what triggers it.
function setShakeProgress(fraction: number): void {
  const pct = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
  shakeProgressFill.style.width = `${pct}%`;
}

function feedSample(
  acc: ReturnType<typeof createShakeAccumulator>,
  timer: ReturnType<typeof createHardShakeTimer>,
  s: AccelSample,
): void {
  const energy = acc.push(s);
  setCylinderEnergy(cylinderEl, energy, EMIT_THRESHOLD);
  if (energy >= EMIT_THRESHOLD * CLACK_FRACTION) sound.clack(energy);
  const { ready } = timer.update(energy, EMIT_THRESHOLD, performance.now());
  setShakeProgress(timer.elapsedMs / timer.requiredMs);
  if (ready && shouldEmit(energy, s)) reveal(drawStick(Math.random));
}

function beginMotionShake(): void {
  hide(shakeFallback);
  hide(shakeInstant);
  hide(shakeDenied);
  show(shakeMotion);
  show(shakeProgress);
  show(shakeProgressHint);
  setShakeProgress(0);
  resetCylinderEmit(cylinderEl);
  setCylinderEnergy(cylinderEl, 0, EMIT_THRESHOLD);
  const acc = createShakeAccumulator();
  const timer = createHardShakeTimer(randomShakeDuration());
  let motionReceived = false;

  const unsubscribe = onMotion((s) => {
    motionReceived = true;
    if (timeoutId !== null) { window.clearTimeout(timeoutId); timeoutId = null; }
    feedSample(acc, timer, s);
  });

  let timeoutId: number | null = window.setTimeout(() => {
    timeoutId = null;
    if (!motionReceived) {
      unsubscribe();
      // Mobile devices must keep using real gyro/accelerometer input — never
      // silently drop them into the tap/mouse/spacebar fallback below.
      if (isMobile) beginMotionDenied();
      else beginFallbackShake();
    }
  }, MOTION_TIMEOUT_MS);

  stopShakePhase = () => {
    if (timeoutId !== null) { window.clearTimeout(timeoutId); timeoutId = null; }
    unsubscribe();
  };
}

// --- mobile-only: no motion signal arrived (permission denied / sensor unsupported) —
// offer a retry instead of ever falling back to tap/mouse/spacebar on a phone. ---
function beginMotionDenied(): void {
  hide(shakeMotion);
  hide(shakeFallback);
  hide(shakeInstant);
  hide(shakeProgress);
  hide(shakeProgressHint);
  show(shakeDenied);
  resetCylinderEmit(cylinderEl);

  const onRetry = async () => {
    btnRetryMotion.disabled = true;
    const perm = await requestMotion();
    motionGranted = perm === "granted";
    btnRetryMotion.disabled = false;
    if (motionGranted) {
      btnRetryMotion.removeEventListener("click", onRetry);
      hide(shakeDenied);
      beginMotionShake();
    }
    // still not granted — stay on this screen so the user can retry again
  };
  btnRetryMotion.addEventListener("click", onRetry);
  stopShakePhase = () => btnRetryMotion.removeEventListener("click", onRetry);
}

function beginFallbackShake(): void {
  hide(shakeMotion);
  hide(shakeInstant);
  hide(shakeDenied);
  show(shakeFallback);
  show(shakeProgress);
  show(shakeProgressHint);
  setShakeProgress(0);
  resetCylinderEmit(cylinderEl);
  const acc = createShakeAccumulator();
  const timer = createHardShakeTimer(randomShakeDuration());

  const onMash = () => feedSample(acc, timer, MASH_SAMPLE);
  const onMouseMove = () => feedSample(acc, timer, MOUSE_SAMPLE);
  const onKeydown = (e: KeyboardEvent) => {
    if (e.code === "Space") { e.preventDefault(); feedSample(acc, timer, MASH_SAMPLE); }
  };

  btnMash.addEventListener("click", onMash);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("keydown", onKeydown);

  stopShakePhase = () => {
    btnMash.removeEventListener("click", onMash);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("keydown", onKeydown);
  };
}

function beginInstantDraw(): void {
  hide(shakeMotion);
  hide(shakeFallback);
  hide(shakeDenied);
  hide(shakeProgress);
  hide(shakeProgressHint);
  show(shakeInstant);
  resetCylinderEmit(cylinderEl);
  const onDraw = () => reveal(drawStick(Math.random));
  btnDrawInstant.addEventListener("click", onDraw);
  stopShakePhase = () => btnDrawInstant.removeEventListener("click", onDraw);
}

function enterShakePhase(): void {
  show(screenShake);
  if (reducedMotion) { beginInstantDraw(); return; }
  if (motionGranted) { beginMotionShake(); return; }
  // No motion permission yet: mobile devices retry for real gyro input, desktop
  // browsers (no motion hardware to grant) get the tap/mouse/spacebar fallback.
  if (isMobile) beginMotionDenied();
  else beginFallbackShake();
}

// --- #btn-start: request permission (once) then enter the shake phase ---
btnStart.addEventListener("click", async () => {
  hide(disclaimer);
  hide(screenIntention);

  if (reducedMotion) { enterShakePhase(); return; }

  const perm = await requestMotion();
  motionGranted = perm === "granted";
  enterShakePhase();
});

// --- #btn-again: soft note, then loop back into the shake/instant flow ---
btnAgain.addEventListener("click", () => {
  if (!againArmed) {
    againArmed = true;
    show(againNote);
    return;
  }
  againArmed = false;
  hide(againNote);
  localStorage.removeItem(LAST_KEY);
  hide(screenSlip);
  enterShakePhase();
});

// --- share ---
btnShare.addEventListener("click", async () => {
  if (!currentFortune) return;
  const title = shareTitle(currentFortune);
  const text = shareBody(currentFortune);
  if (navigator.share) {
    try { await navigator.share({ title, text }); return; } catch { /* cancelled — fall through to clipboard */ }
  }
  try { await navigator.clipboard.writeText(`${title}\n${text}`); } catch { /* clipboard unavailable — no-op */ }
});

// --- sound toggle + first-gesture resume (fleet convention) ---
function updateSoundButton(): void {
  btnSound.textContent = sound.enabled ? "เสียง: เปิด" : "เสียง: ปิด";
  btnSound.setAttribute("aria-pressed", String(sound.enabled));
}
sound.setEnabled(loadSoundPref());
updateSoundButton();

btnSound.addEventListener("click", () => {
  const next = !sound.enabled;
  sound.setEnabled(next);
  saveSoundPref(next);
  updateSoundButton();
});

function onFirstPointerDown(): void {
  sound.resume();
  window.removeEventListener("pointerdown", onFirstPointerDown);
}
window.addEventListener("pointerdown", onFirstPointerDown);

// --- init: resume last drawn slip on reload, else show the intention screen ---
function init(): void {
  const lastNo = Number(localStorage.getItem(LAST_KEY));
  if (Number.isInteger(lastNo) && lastNo >= 1 && lastNo <= 28) {
    renderSlip(getFortune(lastNo));
    hide(screenIntention);
    hide(screenShake);
    show(screenSlip);
    return;
  }
  initDisclaimer();
}
init();
