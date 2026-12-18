// All sound is synthesized: paper, glass, a low lantern hum.
// Nothing loads, nothing phones home.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type, gain, slideTo) {
  const ac = audio();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function paperNoise(dur, gain, freq) {
  const ac = audio();
  if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  deal() { paperNoise(0.09, 0.12, 1800); },
  play() { paperNoise(0.12, 0.16, 1200); tone(220, 0, 0.08, 'triangle', 0.03); },
  flip() { paperNoise(0.07, 0.1, 2400); },
  trickWin() { tone(523.25, 0, 0.22, 'sine', 0.07); tone(783.99, 0.09, 0.3, 'sine', 0.07); },
  trickLose() { tone(196, 0, 0.3, 'sine', 0.06, 147); },
  bid() { tone(392, 0, 0.14, 'triangle', 0.06); tone(587.33, 0.08, 0.2, 'triangle', 0.06); },
  boon() { [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, i * 0.09, 0.34, 'sine', 0.06)); },
  salvage() { tone(329.63, 0, 0.18, 'sine', 0.06, 493.88); paperNoise(0.1, 0.08, 2000); },
  victory() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.14, 0.55, 'triangle', 0.08)); },
  defeat() { [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, i * 0.2, 0.6, 'sine', 0.07)); },
  deny() { tone(155.56, 0, 0.16, 'square', 0.025); },
};
