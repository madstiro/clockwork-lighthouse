// audio.js — tiny synthesized sounds, made with the Web Audio API.
// No audio files, no network: every sound is an oscillator shaped in code.
// All calls are safe before any user gesture (the context is created lazily).

let ctx = null;

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, when = 0) {
  const ac = audioCtx();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Sound is garnish; a silent game is still a complete game.
  }
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  pickup() { tone(523, 0.12, 'sine', 0.12); tone(784, 0.18, 'sine', 0.12, 0.09); },
  unlock() { tone(392, 0.1, 'square', 0.06); tone(587, 0.16, 'square', 0.06, 0.1); },
  gear() { tone(180, 0.09, 'sawtooth', 0.07); tone(240, 0.09, 'sawtooth', 0.05, 0.07); },
  aligned() { tone(523, 0.12, 'sine', 0.12); tone(659, 0.12, 'sine', 0.12, 0.1); tone(784, 0.22, 'sine', 0.12, 0.2); },
  pour() { tone(300, 0.25, 'sine', 0.06); tone(220, 0.3, 'sine', 0.05, 0.12); },
  strike() { tone(1200, 0.05, 'square', 0.05); tone(880, 0.4, 'sine', 0.1, 0.06); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'sine', 0.12, i * 0.14));
  },
};
