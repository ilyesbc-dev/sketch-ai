// Lightweight Web Audio API arcade sound synthesizer (100% offline, zero assets)

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + delay);
  gain.gain.setValueAtTime(0.0001, c.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(gainVal, c.currentTime + delay + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + delay + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(c.currentTime + delay);
  osc.stop(c.currentTime + delay + duration + 0.02);
}

export const sfx = {
  click(enabled: boolean) {
    if (!enabled) return;
    tone(520, 0.07, 'triangle', 0.06);
  },
  clear(enabled: boolean) {
    if (!enabled) return;
    tone(320, 0.09, 'sawtooth', 0.05);
    tone(190, 0.14, 'sawtooth', 0.04, 0.06);
  },
  submit(enabled: boolean) {
    if (!enabled) return;
    tone(440, 0.1, 'triangle', 0.07);
    tone(660, 0.12, 'triangle', 0.07, 0.07);
  },
  success(enabled: boolean) {
    if (!enabled) return;
    tone(523.25, 0.14, 'triangle', 0.08, 0);
    tone(659.25, 0.14, 'triangle', 0.08, 0.1);
    tone(783.99, 0.16, 'triangle', 0.08, 0.2);
    tone(1046.5, 0.32, 'sine', 0.09, 0.32);
  },
  fail(enabled: boolean) {
    if (!enabled) return;
    tone(300, 0.18, 'sawtooth', 0.05, 0);
    tone(220, 0.28, 'sawtooth', 0.05, 0.14);
  },
  tick(enabled: boolean) {
    if (!enabled) return;
    tone(880, 0.04, 'sine', 0.035);
  },
  gestureLock(enabled: boolean) {
    if (!enabled) return;
    tone(698, 0.09, 'sine', 0.06);
  },
};
