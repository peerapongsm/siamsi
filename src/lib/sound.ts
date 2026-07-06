const KEY = "siamsi:sound";

export function loadSoundPref(store: Storage = localStorage): boolean {
  try { return store.getItem(KEY) === "1"; } catch { return false; }
}

export function saveSoundPref(on: boolean, store: Storage = localStorage): void {
  try { store.setItem(KEY, on ? "1" : "0"); } catch { /* ignore */ }
}

type Ctor = typeof AudioContext;

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

export class SoundEngine {
  private _enabled = false;
  private ctx: AudioContext | null = null;

  get enabled(): boolean {
    return this._enabled;
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const C: Ctor | undefined =
      (globalThis as unknown as { AudioContext?: Ctor }).AudioContext ??
      (globalThis as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext;
    if (!C) return null;
    this.ctx = new C();
    return this.ctx;
  }

  setEnabled(on: boolean): void {
    this._enabled = on;
    if (on) this.resume();
  }

  /** Lazily creates the AudioContext and resumes it. Call from a pointerdown handler. */
  resume(): void {
    const ctx = this.ensure();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  }

  /** Bamboo-stick clatter: filtered noise burst, gain + duration scaled by shake energy. No-op if disabled. */
  clack(energy: number): void {
    if (!this._enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();

    const t = clamp(energy, 0, 100) / 100; // normalized 0..1
    const duration = 0.05 + t * 0.1; // 50ms (gentle) .. 150ms (hard shake)
    const peakGain = 0.05 + t * 0.25; // quiet .. loud, kept well under clipping

    const now = ctx.currentTime;
    const sampleCount = Math.max(1, Math.round(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2200;
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peakGain, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);
  }

  /** Soft reveal chime: gentle sine blip with a slow attack/decay envelope. No-op if disabled. */
  chime(): void {
    if (!this._enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.15);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.15, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }
}
