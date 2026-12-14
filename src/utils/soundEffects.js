/**
 * Multi-Layered AAA Anime Gacha Audio Engine (Web Audio API)
 * - Master Bus dengan DynamicsCompressor + Procedural Stereo Hall Shimmer Reverb
 * - FM Crystal Bells, Detuned Stereo Super-Chords, Airy Card Whooshes, & 808 Sub Impacts
 * + Persistent Looping Background Music (BGM) Controller.
 */

let audioCtx = null;
let masterBus = null;
let cachedNoiseBuffer = null;
let isMuted = false;

// === BGM SINGLETON CONTROLLER ===
let bgmAudio = null;
let bgmVolume = 0.45;
let bgmDuckTimer = null;
let bgmRestoreTimer = null;
let bgmStateListeners = new Set();

function notifyBgmListeners() {
  const playing = Boolean(bgmAudio && !bgmAudio.paused && !isMuted);
  bgmStateListeners.forEach((cb) => cb(playing));
}

function getBgmAudio() {
  if (typeof window === 'undefined') return null;
  if (!bgmAudio) {
    bgmAudio = new Audio('/audio/bgm.mp3');
    bgmAudio.loop = true;
    bgmAudio.volume = bgmVolume;
    bgmAudio.muted = isMuted;
    bgmAudio.preload = 'auto';
    bgmAudio.addEventListener('play', notifyBgmListeners);
    bgmAudio.addEventListener('pause', notifyBgmListeners);
  }
  return bgmAudio;
}

export function tryPlayBgm() {
  const audio = getBgmAudio();
  if (!audio || isMuted) return Promise.resolve(false);
  return audio
    .play()
    .then(() => {
      notifyBgmListeners();
      return true;
    })
    .catch(() => {
      notifyBgmListeners();
      return false;
    });
}

/**
 * Menginisialisasi BGM agar langsung diputar saat load atau otomatis aktif
 * pada interaksi pertama user (mengikuti aturan autoplay browser).
 */
export function initBgm(onPlayStateChange) {
  if (typeof window === 'undefined') return () => {};
  getBgmAudio();
  if (onPlayStateChange) {
    bgmStateListeners.add(onPlayStateChange);
  }

  let unlocked = false;
  const unlockAndPlay = () => {
    if (unlocked) return;
    tryPlayBgm().then((ok) => {
      if (ok) {
        unlocked = true;
        cleanupListeners();
      }
    });
  };

  const cleanupListeners = () => {
    window.removeEventListener('pointerdown', unlockAndPlay);
    window.removeEventListener('click', unlockAndPlay);
    window.removeEventListener('keydown', unlockAndPlay);
  };

  window.addEventListener('pointerdown', unlockAndPlay, { passive: true });
  window.addEventListener('click', unlockAndPlay, { passive: true });
  window.addEventListener('keydown', unlockAndPlay, { passive: true });

  tryPlayBgm().then((ok) => {
    if (ok) {
      unlocked = true;
      cleanupListeners();
    }
  });

  notifyBgmListeners();

  return () => {
    cleanupListeners();
    if (onPlayStateChange) {
      bgmStateListeners.delete(onPlayStateChange);
    }
  };
}

export function setBgmVolume(vol) {
  const clamped = Math.max(0, Math.min(1, Number(vol)));
  bgmVolume = clamped;
  const audio = getBgmAudio();
  if (audio) {
    audio.volume = clamped;
    if (clamped > 0 && isMuted) {
      setAudioMuted(false);
    }
  }
}

export function getBgmVolume() {
  return bgmVolume;
}

export function restoreBgmVolume(smooth = true) {
  if (bgmDuckTimer) {
    clearTimeout(bgmDuckTimer);
    bgmDuckTimer = null;
  }
  if (bgmRestoreTimer) {
    clearInterval(bgmRestoreTimer);
    bgmRestoreTimer = null;
  }
  if (!bgmAudio) return;

  if (!smooth || bgmAudio.volume >= bgmVolume) {
    bgmAudio.volume = bgmVolume;
    return;
  }

  const startVol = bgmAudio.volume;
  const steps = 6;
  let step = 0;
  bgmRestoreTimer = setInterval(() => {
    step += 1;
    if (!bgmAudio || step >= steps) {
      if (bgmAudio) bgmAudio.volume = bgmVolume;
      clearInterval(bgmRestoreTimer);
      bgmRestoreTimer = null;
      return;
    }
    bgmAudio.volume = startVol + ((bgmVolume - startVol) * step) / steps;
  }, 45);
}

/**
 * Menurunkan volume BGM sementara saat S-Rank Anomaly Riser berbunyi
 * agar efek drop terasa lebih dramatis.
 */
export function duckBgm(factor = 0.2, durationMs = 1500) {
  if (!bgmAudio || isMuted) return;
  if (bgmDuckTimer) clearTimeout(bgmDuckTimer);
  if (bgmRestoreTimer) {
    clearInterval(bgmRestoreTimer);
    bgmRestoreTimer = null;
  }
  bgmAudio.volume = Math.max(0, Math.min(1, bgmVolume * factor));
  bgmDuckTimer = setTimeout(() => {
    restoreBgmVolume(true);
  }, durationMs);
}

export function setAudioMuted(muted) {
  isMuted = Boolean(muted);
  const audio = getBgmAudio();
  if (audio) {
    audio.muted = isMuted;
    if (!isMuted && audio.paused) {
      tryPlayBgm();
    } else {
      notifyBgmListeners();
    }
  }
}

export function getAudioMuted() {
  return isMuted;
}

// === MASTER AUDIO BUS, SHIMMER REVERB & SYNTH PRIMITIVES ===

function getCtx() {
  if (isMuted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getMasterBus(ctx) {
  if (masterBus && masterBus.ctx === ctx) return masterBus;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, ctx.currentTime);
  compressor.knee.setValueAtTime(18, ctx.currentTime);
  compressor.ratio.setValueAtTime(6, ctx.currentTime);
  compressor.attack.setValueAtTime(0.003, ctx.currentTime);
  compressor.release.setValueAtTime(0.18, ctx.currentTime);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.92, ctx.currentTime);
  masterGain.connect(compressor);
  compressor.connect(ctx.destination);

  // Procedural Stereo Hall Shimmer Reverb (1.35s)
  const irLength = Math.floor(ctx.sampleRate * 1.35);
  const irBuffer = ctx.createBuffer(2, irLength, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = irBuffer.getChannelData(ch);
    let prev = 0;
    for (let i = 0; i < irLength; i++) {
      const env = Math.pow(1 - i / irLength, 2.75);
      const white = Math.random() * 2 - 1;
      // Gentle high-pass velvet tail so low-end stays tight
      const hp = white - prev * 0.45;
      prev = white;
      data[i] = hp * env * 0.48;
    }
  }

  const convolver = ctx.createConvolver();
  convolver.buffer = irBuffer;

  const reverbReturn = ctx.createGain();
  reverbReturn.gain.setValueAtTime(0.45, ctx.currentTime);
  convolver.connect(reverbReturn);
  reverbReturn.connect(masterGain);

  masterBus = { ctx, dry: masterGain, wet: convolver };
  return masterBus;
}

function getNoiseBuffer(ctx) {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const len = Math.floor(ctx.sampleRate * 1.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buf;
  return buf;
}

function routeWithPan(ctx, bus, sourceNode, pan = 0, reverbSend = 0) {
  let outNode = sourceNode;
  if (pan !== 0 && ctx.createStereoPanner) {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
    sourceNode.connect(panner);
    outNode = panner;
  }
  outNode.connect(bus.dry);
  if (reverbSend > 0) {
    const send = ctx.createGain();
    send.gain.setValueAtTime(reverbSend, ctx.currentTime);
    outNode.connect(send);
    send.connect(bus.wet);
  }
}

/**
 * FM Crystal Bell (suara *TING* khas gacha SSR/5-Star).
 */
function playFmBell(
  ctx,
  bus,
  {
    freq,
    time,
    duration = 0.65,
    gain = 0.14,
    modRatio = 2.0,
    modIndex = 2.6,
    pan = 0,
    reverb = 0.42,
  }
) {
  const carrier = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  const env = ctx.createGain();

  carrier.type = 'sine';
  carrier.frequency.setValueAtTime(freq, time);

  mod.type = 'sine';
  mod.frequency.setValueAtTime(freq * modRatio, time);
  modGain.gain.setValueAtTime(freq * modIndex, time);
  modGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * 0.08), time + duration * 0.55);

  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(gain, time + 0.007);
  env.gain.exponentialRampToValueAtTime(0.0008, time + duration);

  mod.connect(modGain);
  modGain.connect(carrier.frequency);
  carrier.connect(env);
  routeWithPan(ctx, bus, env, pan, reverb);

  mod.start(time);
  carrier.start(time);
  mod.stop(time + duration + 0.02);
  carrier.stop(time + duration + 0.02);
}

/**
 * Detuned Stereo Unison Chord Swell untuk impact rarity.
 */
function playSuperChord(
  ctx,
  bus,
  { freqs, time, duration = 0.9, gain = 0.08, filterStart = 900, filterEnd = 3800, reverb = 0.4 }
) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.setValueAtTime(1.8, time);
  filter.frequency.setValueAtTime(filterStart, time);
  filter.frequency.exponentialRampToValueAtTime(filterEnd, time + Math.min(0.28, duration * 0.45));

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(gain, time + 0.03);
  env.gain.exponentialRampToValueAtTime(0.0008, time + duration);

  filter.connect(env);
  routeWithPan(ctx, bus, env, 0, reverb);

  freqs.forEach((f) => {
    [-9, 9].forEach((detune) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);
      osc.detune.setValueAtTime(detune, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    });
  });
}

/**
 * Filtered Noise Whoosh untuk tebasan kartu, portal warp & transisi TV.
 */
function playWhoosh(
  ctx,
  bus,
  {
    time,
    duration = 0.28,
    startFreq = 500,
    endFreq = 3200,
    q = 1.6,
    gain = 0.14,
    panStart = -0.35,
    panEnd = 0.35,
    reverb = 0.25,
  }
) {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(q, time);
  filter.frequency.setValueAtTime(startFreq, time);
  filter.frequency.exponentialRampToValueAtTime(endFreq, time + duration);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(gain, time + duration * 0.35);
  env.gain.exponentialRampToValueAtTime(0.0008, time + duration);

  src.connect(filter);
  filter.connect(env);

  if (ctx.createStereoPanner) {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(panStart, time);
    panner.pan.linearRampToValueAtTime(panEnd, time + duration);
    env.connect(panner);
    panner.connect(bus.dry);
    if (reverb > 0) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(reverb, time);
      panner.connect(send);
      send.connect(bus.wet);
    }
  } else {
    routeWithPan(ctx, bus, env, 0, reverb);
  }

  src.start(time);
  src.stop(time + duration + 0.02);
}

/**
 * Punchy 808 Sub-Bass Impact + Transient Click.
 */
function playSubImpact(
  ctx,
  bus,
  { time, startFreq = 195, endFreq = 36, duration = 0.48, gain = 0.28 }
) {
  const sub = ctx.createOscillator();
  const subEnv = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(startFreq, time);
  sub.frequency.exponentialRampToValueAtTime(endFreq, time + Math.min(0.14, duration * 0.35));

  subEnv.gain.setValueAtTime(gain, time);
  subEnv.gain.exponentialRampToValueAtTime(0.001, time + duration);

  // Subtle harmonic punch layer
  const punch = ctx.createOscillator();
  const punchEnv = ctx.createGain();
  punch.type = 'triangle';
  punch.frequency.setValueAtTime(startFreq * 1.4, time);
  punch.frequency.exponentialRampToValueAtTime(52, time + 0.11);
  punchEnv.gain.setValueAtTime(gain * 0.55, time);
  punchEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

  sub.connect(subEnv);
  punch.connect(punchEnv);
  subEnv.connect(bus.dry);
  punchEnv.connect(bus.dry);

  sub.start(time);
  punch.start(time);
  sub.stop(time + duration + 0.02);
  punch.stop(time + 0.15);
}

// === PUBLIC GACHA SFX API ===

export function playUiClick(pitch = 660) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  // Tactile switch snap
  playWhoosh(ctx, bus, {
    time: now,
    duration: 0.028,
    startFreq: 2600,
    endFreq: 4800,
    q: 2.2,
    gain: 0.06,
    panStart: 0,
    panEnd: 0,
    reverb: 0.08,
  });

  playFmBell(ctx, bus, {
    freq: pitch,
    time: now,
    duration: 0.09,
    gain: 0.075,
    modRatio: 1.5,
    modIndex: 1.2,
    reverb: 0.12,
  });
}

/**
 * Suara saat klik 1x / 10x SEARCH: latch mekanik + warp whoosh + crystal prism chime!
 */
export function playPullConfirm(count = 1) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  playSubImpact(ctx, bus, { time: now, startFreq: 160, endFreq: 55, duration: 0.2, gain: 0.16 });
  playWhoosh(ctx, bus, {
    time: now,
    duration: 0.34,
    startFreq: 420,
    endFreq: 3600,
    gain: 0.13,
    panStart: -0.5,
    panEnd: 0.5,
    reverb: 0.3,
  });

  // Activation crystal chimes
  playFmBell(ctx, bus, { freq: 783.99, time: now + 0.02, duration: 0.38, gain: 0.11, pan: -0.2 });
  playFmBell(ctx, bus, { freq: 1174.66, time: now + 0.08, duration: 0.45, gain: 0.12, pan: 0.2 });

  if (count >= 10) {
    playFmBell(ctx, bus, { freq: 1567.98, time: now + 0.15, duration: 0.55, gain: 0.1, pan: -0.15 });
    playFmBell(ctx, bus, { freq: 1975.53, time: now + 0.21, duration: 0.6, gain: 0.1, pan: 0.15 });
  }
}

export function playTapeInsert() {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  // Dual cassette mechanical latch clack
  playSubImpact(ctx, bus, { time: now, startFreq: 145, endFreq: 48, duration: 0.12, gain: 0.18 });
  playSubImpact(ctx, bus, { time: now + 0.075, startFreq: 210, endFreq: 68, duration: 0.14, gain: 0.16 });

  // CRT High-Voltage spool-up turbine
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(140, now + 0.05);
  osc.frequency.exponentialRampToValueAtTime(1480, now + 0.34);

  filter.type = 'bandpass';
  filter.Q.setValueAtTime(2.5, now + 0.05);
  filter.frequency.setValueAtTime(400, now + 0.05);
  filter.frequency.exponentialRampToValueAtTime(3200, now + 0.34);

  env.gain.setValueAtTime(0.001, now + 0.05);
  env.gain.linearRampToValueAtTime(0.11, now + 0.16);
  env.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

  osc.connect(filter);
  filter.connect(env);
  routeWithPan(ctx, bus, env, 0, 0.2);

  osc.start(now + 0.05);
  osc.stop(now + 0.38);
}

export function playTvStaticBurst(duration = 0.28) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  playWhoosh(ctx, bus, {
    time: now,
    duration,
    startFreq: 1200,
    endFreq: 2900,
    q: 0.9,
    gain: 0.11,
    panStart: -0.25,
    panEnd: 0.25,
    reverb: 0.18,
  });
}

/**
 * Tick cepat saat scanner mengunci TV sebelum menyala ("LOCKING...").
 */
export function playScannerTick(slotIndex = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;
  const pan = ((slotIndex % 5) - 2) * 0.28;

  playFmBell(ctx, bus, {
    freq: 1480 + slotIndex * 85,
    time: now,
    duration: 0.055,
    gain: 0.05,
    modRatio: 1.4,
    modIndex: 0.8,
    pan,
    reverb: 0.1,
  });
}

export function playTvChannelLight(rank, slotIndex = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;
  const pan = ((slotIndex % 5) - 2) * 0.3;

  if (rank === 'B') {
    // Ascending cyan FM pluck
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 932.33, 1046.5, 1174.66, 1318.5];
    const freq = scale[slotIndex % scale.length];
    playFmBell(ctx, bus, {
      freq,
      time: now,
      duration: 0.24,
      gain: 0.09,
      modRatio: 2.0,
      modIndex: 1.5,
      pan,
      reverb: 0.24,
    });
    return;
  }

  if (rank === 'A') {
    // Punchy pop + Neon Violet Dual Crystal Bell
    playSubImpact(ctx, bus, { time: now, startFreq: 170, endFreq: 52, duration: 0.18, gain: 0.15 });
    playWhoosh(ctx, bus, {
      time: now,
      duration: 0.18,
      startFreq: 900,
      endFreq: 3800,
      gain: 0.09,
      panStart: pan,
      panEnd: pan,
      reverb: 0.3,
    });
    playFmBell(ctx, bus, {
      freq: 659.25,
      time: now,
      duration: 0.55,
      gain: 0.13,
      modRatio: 2.0,
      modIndex: 2.4,
      pan,
      reverb: 0.45,
    });
    playFmBell(ctx, bus, {
      freq: 987.77,
      time: now + 0.045,
      duration: 0.6,
      gain: 0.12,
      modRatio: 2.0,
      modIndex: 2.2,
      pan: pan * 0.6,
      reverb: 0.5,
    });
    playFmBell(ctx, bus, {
      freq: 1661.22,
      time: now + 0.09,
      duration: 0.5,
      gain: 0.08,
      modRatio: 3.0,
      modIndex: 1.8,
      pan: -pan * 0.5,
      reverb: 0.55,
    });
    return;
  }

  // S-Rank channel light
  [880, 1108.73, 1318.51, 1760].forEach((f, idx) => {
    playFmBell(ctx, bus, {
      freq: f,
      time: now + idx * 0.035,
      duration: 0.85,
      gain: 0.12,
      pan: (idx - 1.5) * 0.25,
      reverb: 0.55,
    });
  });
}

/**
 * 4-Layer S-Rank Anticipation Riser:
 * 1) Detuned turbine sweep 2) Accelerating slot ticks 3) Suction air whoosh 4) Micro-silence before drop!
 */
export function playSRankRiser(duration = 0.56) {
  duckBgm(0.16, Math.round(duration * 1000) + 1150);
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;
  const endSweep = Math.max(0.2, duration - 0.035); // 35ms micro-silence gap before drop!

  // Layer 1: Stereo detuned turbine pitch riser
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(2.6, now);
  filter.frequency.setValueAtTime(380, now);
  filter.frequency.exponentialRampToValueAtTime(4200, now + endSweep);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.015, now);
  env.gain.exponentialRampToValueAtTime(0.16, now + endSweep * 0.92);
  env.gain.linearRampToValueAtTime(0.0001, now + endSweep);

  filter.connect(env);
  routeWithPan(ctx, bus, env, 0, 0.28);

  [-11, 11].forEach((detune) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + endSweep);
    osc.detune.setValueAtTime(detune, now);
    osc.connect(filter);
    osc.start(now);
    osc.stop(now + endSweep + 0.02);
  });

  // Layer 2: Suction reverse whoosh
  playWhoosh(ctx, bus, {
    time: now,
    duration: endSweep,
    startFreq: 350,
    endFreq: 5800,
    q: 1.4,
    gain: 0.14,
    panStart: 0.5,
    panEnd: 0,
    reverb: 0.35,
  });

  // Layer 3: 8 accelerating jackpot lock ticks
  const tickOffsets = [0.04, 0.13, 0.21, 0.28, 0.34, 0.39, 0.44, 0.48];
  tickOffsets.forEach((offset, idx) => {
    if (offset >= endSweep) return;
    playFmBell(ctx, bus, {
      freq: 920 + idx * 195,
      time: now + offset,
      duration: 0.065,
      gain: 0.075 + idx * 0.006,
      modRatio: 2.0,
      modIndex: 2.2,
      pan: idx % 2 === 0 ? -0.3 : 0.3,
      reverb: 0.22,
    });
  });
}

/**
 * 5-Layer Legendary S-Rank Jackpot Supernova Explosion!
 */
export function playSRankGlitchDrop() {
  const ctx = getCtx();
  if (ctx) {
    const bus = getMasterBus(ctx);
    const now = ctx.currentTime;

    // 1. Earthquake 808 Sub Impact + Prism Shatter Whoosh
    playSubImpact(ctx, bus, { time: now, startFreq: 215, endFreq: 34, duration: 0.62, gain: 0.32 });
    playWhoosh(ctx, bus, {
      time: now,
      duration: 0.42,
      startFreq: 3800,
      endFreq: 520,
      q: 1.0,
      gain: 0.18,
      panStart: -0.6,
      panEnd: 0.6,
      reverb: 0.48,
    });

    // 2. Wide Stereo Golden Power Chord Swell (Dmaj9)
    playSuperChord(ctx, bus, {
      freqs: [293.66, 369.99, 440.0, 554.37, 659.25],
      time: now + 0.02,
      duration: 1.15,
      gain: 0.095,
      filterStart: 750,
      filterEnd: 4600,
      reverb: 0.5,
    });

    // 3. Crystalline Golden Bell Fanfare
    const fanfare = [587.33, 739.99, 880.0, 1108.73, 1174.66, 1479.98];
    fanfare.forEach((freq, idx) => {
      playFmBell(ctx, bus, {
        freq,
        time: now + 0.02 + idx * 0.048,
        duration: 1.05,
        gain: 0.14,
        modRatio: 2.0,
        modIndex: 2.8,
        pan: (idx - 2.5) * 0.22,
        reverb: 0.58,
      });
    });

    // 4. Jackpot Starlight Glitter Cascade (12 crystal sparkles panning across stereo)
    const sparkles = [2349, 2960, 3520, 4435, 2637, 3136, 3951, 4699, 2960, 3520, 4186, 4978];
    sparkles.forEach((freq, i) => {
      playFmBell(ctx, bus, {
        freq,
        time: now + 0.18 + i * 0.062,
        duration: 0.34,
        gain: 0.055,
        modRatio: 3.0,
        modIndex: 1.9,
        pan: -0.75 + (i / (sparkles.length - 1)) * 1.5,
        reverb: 0.6,
      });
    });
  }

  // Kembalikan BGM pelan-pelan setelah chord emas mekar
  setTimeout(() => {
    restoreBgmVolume(true);
  }, 550);
}

/**
 * Portal Warp Dive Whoosh saat kamera zoom-in masuk ke tabung CRT pemenang.
 */
export function playZoomWhoosh(highestRank = 'B') {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  playWhoosh(ctx, bus, {
    time: now,
    duration: 0.55,
    startFreq: 320,
    endFreq: 4600,
    q: 1.9,
    gain: 0.17,
    panStart: -0.45,
    panEnd: 0.45,
    reverb: 0.42,
  });

  playSubImpact(ctx, bus, {
    time: now + 0.08,
    startFreq: 140,
    endFreq: 42,
    duration: 0.35,
    gain: highestRank === 'S' ? 0.22 : 0.14,
  });

  if (highestRank === 'S' || highestRank === 'A') {
    playFmBell(ctx, bus, {
      freq: highestRank === 'S' ? 1174.66 : 880,
      time: now + 0.12,
      duration: 0.55,
      gain: 0.11,
      reverb: 0.55,
    });
  }
}

export function playRevealImpact(rank) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  // Diagonal anime card slash whoosh
  playWhoosh(ctx, bus, {
    time: now,
    duration: 0.24,
    startFreq: 700,
    endFreq: rank === 'S' ? 4800 : 3200,
    q: 1.5,
    gain: rank === 'S' ? 0.17 : 0.11,
    panStart: 0.55,
    panEnd: -0.35,
    reverb: 0.32,
  });

  // Sub-bass impact
  playSubImpact(ctx, bus, {
    time: now,
    startFreq: rank === 'S' ? 220 : rank === 'A' ? 185 : 145,
    endFreq: 38,
    duration: rank === 'S' ? 0.55 : 0.28,
    gain: rank === 'S' ? 0.28 : rank === 'A' ? 0.2 : 0.14,
  });

  if (rank === 'B') {
    playFmBell(ctx, bus, { freq: 523.25, time: now + 0.02, duration: 0.28, gain: 0.09, pan: -0.15 });
    playFmBell(ctx, bus, { freq: 783.99, time: now + 0.07, duration: 0.35, gain: 0.09, pan: 0.15 });
    return;
  }

  if (rank === 'A') {
    // Badge slam metallic accent at +110ms
    playFmBell(ctx, bus, {
      freq: 240,
      time: now + 0.11,
      duration: 0.18,
      gain: 0.11,
      modRatio: 1.41,
      modIndex: 4.5,
      reverb: 0.25,
    });
    // Violet Crystal Bell Chord
    [440, 554.37, 659.25, 880, 1318.51].forEach((f, idx) => {
      playFmBell(ctx, bus, {
        freq: f,
        time: now + 0.03 + idx * 0.045,
        duration: 0.65,
        gain: 0.11,
        pan: (idx - 2) * 0.22,
        reverb: 0.48,
      });
    });
    return;
  }

  // S-RANK HEROIC OBTAIN FANFARE!
  // 1. Metallic Rank Badge Slam synced to animate-slam-badge (+115ms)
  playSubImpact(ctx, bus, { time: now + 0.115, startFreq: 260, endFreq: 55, duration: 0.22, gain: 0.22 });
  playFmBell(ctx, bus, {
    freq: 310,
    time: now + 0.115,
    duration: 0.22,
    gain: 0.12,
    modRatio: 1.41,
    modIndex: 5.0,
    reverb: 0.3,
  });

  // 2. Heroic Fmaj7#11 Lydian Pad Swell
  playSuperChord(ctx, bus, {
    freqs: [349.23, 440.0, 523.25, 659.25, 783.99],
    time: now + 0.03,
    duration: 1.15,
    gain: 0.085,
    filterStart: 850,
    filterEnd: 4600,
    reverb: 0.52,
  });

  // 3. Celestial Harp & Golden Bell Arpeggio
  [698.46, 880.0, 1046.5, 1318.51, 1567.98, 1760.0].forEach((f, idx) => {
    playFmBell(ctx, bus, {
      freq: f,
      time: now + 0.03 + idx * 0.055,
      duration: 0.95,
      gain: 0.13,
      modRatio: 2.0,
      modIndex: 2.7,
      pan: (idx - 2.5) * 0.24,
      reverb: 0.56,
    });
  });

  // 4. Shimmering Starlight Dust
  [2637, 3136, 3520, 4186, 3951, 4699].forEach((f, i) => {
    playFmBell(ctx, bus, {
      freq: f,
      time: now + 0.24 + i * 0.065,
      duration: 0.36,
      gain: 0.05,
      modRatio: 3.0,
      modIndex: 1.8,
      pan: -0.6 + i * 0.24,
      reverb: 0.62,
    });
  });
}

export function playSummaryFanfare(highestRank) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  // Staggered card-deal swish ticks (synced with 55ms card stagger)
  for (let i = 0; i < 6; i++) {
    playWhoosh(ctx, bus, {
      time: now + i * 0.055,
      duration: 0.075,
      startFreq: 1800,
      endFreq: 4200,
      q: 1.8,
      gain: 0.05,
      panStart: -0.6 + i * 0.24,
      panEnd: -0.5 + i * 0.24,
      reverb: 0.18,
    });
  }

  const notes =
    highestRank === 'S'
      ? [587.33, 739.99, 880.0, 1108.73, 1479.98, 1760.0]
      : highestRank === 'A'
        ? [440.0, 554.37, 659.25, 880.0, 1108.73]
        : [392.0, 493.88, 587.33, 783.99];

  if (highestRank === 'S') {
    playSuperChord(ctx, bus, {
      freqs: [293.66, 369.99, 440.0, 554.37],
      time: now + 0.06,
      duration: 1.0,
      gain: 0.075,
      filterStart: 900,
      filterEnd: 4000,
      reverb: 0.48,
    });
  }

  notes.forEach((freq, i) => {
    playFmBell(ctx, bus, {
      freq,
      time: now + 0.06 + i * 0.065,
      duration: highestRank === 'S' ? 0.85 : 0.55,
      gain: highestRank === 'S' ? 0.12 : 0.095,
      modRatio: 2.0,
      modIndex: highestRank === 'S' ? 2.5 : 1.9,
      pan: (i - (notes.length - 1) / 2) * 0.24,
      reverb: 0.45,
    });
  });

  if (highestRank === 'S') {
    [2960, 3520, 4435, 4978].forEach((f, idx) => {
      playFmBell(ctx, bus, {
        freq: f,
        time: now + 0.36 + idx * 0.06,
        duration: 0.35,
        gain: 0.045,
        modRatio: 3.0,
        modIndex: 1.8,
        pan: -0.45 + idx * 0.3,
        reverb: 0.6,
      });
    });
  }
}

// === MONOPOLY BOARD GAME SFX ===

export function playDiceRoll() {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  // Rapid acrylic dice rattle & bounce
  [0, 0.065, 0.13, 0.21, 0.3, 0.41].forEach((offset, idx) => {
    playWhoosh(ctx, bus, {
      time: now + offset,
      duration: 0.04,
      startFreq: 1600 + idx * 140,
      endFreq: 3400,
      q: 2.2,
      gain: 0.065 - idx * 0.005,
      panStart: idx % 2 === 0 ? -0.3 : 0.3,
      panEnd: 0,
      reverb: 0.2,
    });
    playFmBell(ctx, bus, {
      freq: 620 + (idx % 3) * 140,
      time: now + offset,
      duration: 0.05,
      gain: 0.06,
      modRatio: 1.7,
      modIndex: 2.0,
      pan: idx % 2 === 0 ? -0.25 : 0.25,
      reverb: 0.15,
    });
  });
}

export function playStepHop(stepIndex = 0, isRun = false) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;
  const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66];
  const freq = notes[stepIndex % notes.length] * (isRun ? 1.12 : 1.0);

  playFmBell(ctx, bus, {
    freq,
    time: now,
    duration: isRun ? 0.09 : 0.12,
    gain: 0.07,
    modRatio: 2.0,
    modIndex: 1.3,
    pan: ((stepIndex % 4) - 1.5) * 0.16,
    reverb: 0.2,
  });
}

export function playCashRegister() {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  playSubImpact(ctx, bus, { time: now, startFreq: 160, endFreq: 65, duration: 0.14, gain: 0.14 });
  playFmBell(ctx, bus, { freq: 1318.51, time: now + 0.02, duration: 0.26, gain: 0.12, pan: -0.18, reverb: 0.35 });
  playFmBell(ctx, bus, { freq: 1975.53, time: now + 0.08, duration: 0.42, gain: 0.13, pan: 0.18, reverb: 0.45 });
  playFmBell(ctx, bus, { freq: 2637.02, time: now + 0.14, duration: 0.48, gain: 0.09, pan: 0, reverb: 0.5 });
}

export function playRentHit() {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  playSubImpact(ctx, bus, { time: now, startFreq: 175, endFreq: 38, duration: 0.35, gain: 0.24 });
  [440, 392, 329.63].forEach((f, idx) => {
    playFmBell(ctx, bus, {
      freq: f,
      time: now + idx * 0.065,
      duration: 0.26,
      gain: 0.1,
      modRatio: 1.5,
      modIndex: 2.2,
      reverb: 0.3,
    });
  });
}

export function playJailSiren() {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  [0, 0.22].forEach((offset) => {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(680, now + offset);
    osc.frequency.linearRampToValueAtTime(480, now + offset + 0.18);
    env.gain.setValueAtTime(0.08, now + offset);
    env.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.2);
    osc.connect(env);
    routeWithPan(ctx, bus, env, 0, 0.25);
    osc.start(now + offset);
    osc.stop(now + offset + 0.21);
  });
}

export function playSkillCutIn() {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  playSubImpact(ctx, bus, { time: now, startFreq: 210, endFreq: 36, duration: 0.45, gain: 0.28 });
  playWhoosh(ctx, bus, {
    time: now,
    duration: 0.38,
    startFreq: 600,
    endFreq: 5200,
    q: 1.4,
    gain: 0.18,
    panStart: -0.6,
    panEnd: 0.6,
    reverb: 0.45,
  });
  playSuperChord(ctx, bus, {
    freqs: [329.63, 415.3, 493.88, 659.25],
    time: now + 0.04,
    duration: 0.9,
    gain: 0.085,
    filterStart: 900,
    filterEnd: 4600,
    reverb: 0.5,
  });
  [659.25, 987.77, 1318.51, 1661.22].forEach((f, idx) => {
    playFmBell(ctx, bus, {
      freq: f,
      time: now + 0.04 + idx * 0.045,
      duration: 0.7,
      gain: 0.11,
      pan: (idx - 1.5) * 0.24,
      reverb: 0.55,
    });
  });
}

export function playMonopolyVictory(isPlayerWinner = true) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getMasterBus(ctx);
  const now = ctx.currentTime;

  if (isPlayerWinner) {
    playSubImpact(ctx, bus, { time: now, startFreq: 195, endFreq: 38, duration: 0.55, gain: 0.26 });
    playSuperChord(ctx, bus, {
      freqs: [261.63, 329.63, 392.0, 523.25],
      time: now + 0.04,
      duration: 1.4,
      gain: 0.09,
      filterStart: 800,
      filterEnd: 4500,
      reverb: 0.55,
    });
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, idx) => {
      playFmBell(ctx, bus, {
        freq: f,
        time: now + 0.04 + idx * 0.075,
        duration: 1.05,
        gain: 0.13,
        pan: (idx - 2.5) * 0.22,
        reverb: 0.55,
      });
    });
  } else {
    [440, 392, 349.23, 293.66].forEach((f, idx) => {
      playFmBell(ctx, bus, {
        freq: f,
        time: now + idx * 0.12,
        duration: 0.5,
        gain: 0.1,
        reverb: 0.4,
      });
    });
  }
}
