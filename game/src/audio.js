// Tiny WebAudio synth: no assets, all sounds are oscillator/noise recipes.
let ctx = null, muted = false;
export function ensureAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.1, freq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}
export const sfx = {
  card:   () => noise(0.12, 0.08, 2400),
  hit:    () => { noise(0.15, 0.16, 500); tone(140, 0.15, 'triangle', 0.14, 60); },
  block:  () => tone(320, 0.12, 'triangle', 0.1, 220),
  burn:   () => noise(0.35, 0.1, 900),
  hurt:   () => tone(200, 0.2, 'sawtooth', 0.08, 90),
  gold:   () => { tone(1180, 0.09, 'sine', 0.09); tone(1560, 0.14, 'sine', 0.09, null, 0.07); },
  heal:   () => { tone(520, 0.25, 'sine', 0.09, 780); },
  bell:   () => { tone(660, 0.9, 'sine', 0.12); tone(990, 0.7, 'sine', 0.05); tone(1320, 0.5, 'sine', 0.03); },
  death:  () => tone(300, 0.5, 'triangle', 0.12, 50),
  win:    () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, null, i * 0.13)),
  click:  () => tone(700, 0.05, 'sine', 0.05),
  power:  () => { tone(440, 0.3, 'sine', 0.1, 880); noise(0.25, 0.05, 3000); },
};
