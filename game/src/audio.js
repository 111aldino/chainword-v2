// Tiny WebAudio bleeps: link chime, reject buzz, milestone arpeggio, end sting.
// Created lazily on first user gesture; every call is guarded so the game
// never breaks where audio is unavailable.
let context = null;

function ensureContext() {
  if (context) return context;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, startOffset, duration, type = "sine", gainValue = 0.08) {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + startOffset;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  } catch {
    // Audio is decoration; ignore failures.
  }
}

export function playLink(combo = 1) {
  const base = 520 + Math.min(combo, 5) * 40;
  tone(base, 0, 0.12, "triangle");
  tone(base * 1.5, 0.07, 0.14, "triangle");
}

export function playReject() {
  tone(160, 0, 0.18, "sawtooth", 0.06);
}

export function playMilestone() {
  [660, 880, 990, 1320].forEach((freq, i) => tone(freq, i * 0.08, 0.16, "triangle"));
}

export function playEnd() {
  [440, 349, 262].forEach((freq, i) => tone(freq, i * 0.16, 0.3, "sine"));
}

export function playClick() {
  tone(700, 0, 0.06, "square", 0.04);
}
