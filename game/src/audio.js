// Tiny WebAudio synth: no audio files, no network. Starts on first user gesture.
let ctx = null, muted = false;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function tone(freq, dur, type = 'sine', vol = 0.15, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(dur, vol = 0.12, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination); src.start(t0);
}
export const sfx = {
  cast: () => noise(0.35, 0.10, 1400),
  plip: () => { tone(520, 0.18, 'sine', 0.16, 180); noise(0.12, 0.06, 700); },
  bite: () => { tone(1180, 0.12, 'triangle', 0.18); tone(1560, 0.16, 'triangle', 0.16, null, 0.09); },
  hook: () => { tone(300, 0.15, 'square', 0.08, 620); noise(0.2, 0.12, 600); },
  reel: () => tone(1900, 0.03, 'square', 0.025),
  splash: () => noise(0.28, 0.13, 520),
  snap: () => { tone(900, 0.2, 'sawtooth', 0.12, 120); noise(0.15, 0.1, 2200); },
  escape: () => tone(500, 0.35, 'sine', 0.12, 170),
  coin: () => { tone(1320, 0.09, 'square', 0.07); tone(1760, 0.18, 'square', 0.07, null, 0.07); },
  buy: () => { tone(880, 0.1, 'triangle', 0.14); tone(1174, 0.1, 'triangle', 0.14, null, 0.08); tone(1568, 0.2, 'triangle', 0.14, null, 0.16); },
  deny: () => tone(220, 0.18, 'square', 0.08, 160),
  catchJingle: (rare) => {
    const base = rare ? [659, 880, 1108, 1318, 1760] : [523, 659, 784, 1046];
    base.forEach((f, i) => tone(f, 0.22, 'triangle', 0.15, null, i * 0.09));
  },
  dayEnd: () => [784, 659, 587, 523].forEach((f, i) => tone(f, 0.35, 'triangle', 0.13, null, i * 0.16)),
};
