// Native Web Audio API synthesizer for UI & Blind Sketch sound effects.

let audioCtx = null;
let muted = false;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone({ freq, type = 'sine', duration = 0.08, gain = 0.12, delay = 0, endFreq = null }) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }

  amp.gain.setValueAtTime(0.001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(amp);
  amp.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function isSoundMuted() {
  return muted;
}

export function setSoundMuted(nextMuted) {
  muted = Boolean(nextMuted);
}

export function toggleSoundMute() {
  muted = !muted;
  if (!muted) {
    playClick();
  }
  return muted;
}

export function playClick() {
  playTone({ freq: 520, endFreq: 660, type: 'triangle', duration: 0.055, gain: 0.08 });
}

export function playEmoji() {
  playTone({ freq: 580, endFreq: 860, type: 'sine', duration: 0.1, gain: 0.09 });
}

export function playSubmit() {
  playTone({ freq: 440, type: 'triangle', duration: 0.09, gain: 0.1 });
  playTone({ freq: 660, type: 'triangle', duration: 0.14, gain: 0.11, delay: 0.07 });
}

export function playTick(urgent = false) {
  playTone({
    freq: urgent ? 880 : 620,
    type: 'sine',
    duration: 0.07,
    gain: urgent ? 0.13 : 0.09,
  });
}

export function playReveal() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone({
      freq,
      type: 'triangle',
      duration: idx === notes.length - 1 ? 0.28 : 0.12,
      gain: 0.12,
      delay: idx * 0.08,
    });
  });
}

// --- Phase 2: Speed Bomb Defusal SFX ---

function playNoiseBurst({ duration = 0.1, gain = 0.15, filterType = 'bandpass', freq = 1000, endFreq = null, delay = 0 }) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }

  const now = ctx.currentTime + delay;
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

  source.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);

  source.start(now);
  source.stop(now + duration + 0.02);
}

export function playBombTick(strikes = 0) {
  const freqMap = [760, 880, 1020];
  const freq = freqMap[Math.min(Math.max(0, strikes), 2)];
  playTone({ freq, type: 'square', duration: 0.038, gain: 0.065 });
}

export function playWireCut() {
  playNoiseBurst({ duration: 0.065, gain: 0.14, filterType: 'highpass', freq: 1800 });
  playTone({ freq: 1100, endFreq: 280, type: 'triangle', duration: 0.07, gain: 0.09 });
}

export function playButtonPress() {
  playTone({ freq: 360, endFreq: 240, type: 'triangle', duration: 0.045, gain: 0.09 });
}

const SIMON_FREQS = {
  red: 329.63,
  blue: 440,
  yellow: 554.37,
  green: 659.25,
};

export function playSimonTone(color) {
  const freq = SIMON_FREQS[color] || 440;
  playTone({ freq, type: 'sine', duration: 0.13, gain: 0.1 });
}

export function playModuleSolved() {
  const notes = [587.33, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone({
      freq,
      type: 'triangle',
      duration: idx === 2 ? 0.2 : 0.09,
      gain: 0.11,
      delay: idx * 0.07,
    });
  });
}

export function playShieldUnlock() {
  const notes = [493.88, 659.25, 987.77];
  notes.forEach((freq, idx) => {
    playTone({
      freq,
      type: 'sine',
      duration: idx === 2 ? 0.22 : 0.08,
      gain: 0.12,
      delay: idx * 0.055,
    });
  });
}

export function playStrikeBuzz() {
  playTone({ freq: 140, endFreq: 115, type: 'sawtooth', duration: 0.32, gain: 0.14 });
  playTone({ freq: 132, endFreq: 108, type: 'square', duration: 0.32, gain: 0.08 });
}

export function playExplosion() {
  playNoiseBurst({
    duration: 0.8,
    gain: 0.32,
    filterType: 'lowpass',
    freq: 1400,
    endFreq: 90,
  });
  playTone({ freq: 120, endFreq: 28, type: 'sawtooth', duration: 0.72, gain: 0.24 });
}
