/* ==========================================================================
   SOUND EFFECTS
   --------------------------------------------------------------------------
   Web Audio: efek suara hit, miss, combo, game over, stempel, rekor dan klik UI.
   ========================================================================== */

let audioCtx = null;

const SFX_VOLUME = 1.5;
function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    try {
      const realOut = audioCtx.destination;
      const bus = audioCtx.createGain();
      bus.gain.value = SFX_VOLUME * OPT.sfx;
      audioCtx.sfxBus = bus;
      const limiter = audioCtx.createDynamicsCompressor();
      limiter.threshold.value = -6; limiter.knee.value = 6; limiter.ratio.value = 12;
      limiter.attack.value = 0.003; limiter.release.value = 0.15;
      audioCtx.rawDestination = realOut;
      bus.connect(limiter).connect(realOut);
      Object.defineProperty(audioCtx, 'destination', { value: bus, configurable: true });
    } catch (e) {  }
  }
  if (audioCtx.state !== 'running' && audioCtx.state !== 'closed') audioCtx.resume().catch(() => {});
}

const noiseCache = new Map();
function getNoiseBuffer(seconds, decay) {
  const key = seconds + '|' + decay;
  let buf = noiseCache.get(key);
  if (!buf || buf.sampleRate !== audioCtx.sampleRate) {
    const size = Math.floor(audioCtx.sampleRate * seconds);
    buf = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * decay));
    }
    noiseCache.set(key, buf);
  }
  return buf;
}

const HIT_VOLUME = 0;
function getHiNoiseBuffer(seconds, decay, hz) {
  const key = 'hp|' + seconds + '|' + decay + '|' + hz;
  let buf = noiseCache.get(key);
  if (buf && buf.sampleRate === audioCtx.sampleRate) return buf;
  const src = getNoiseBuffer(seconds, decay).getChannelData(0), sr = audioCtx.sampleRate;
  buf = audioCtx.createBuffer(1, src.length, sr);
  const out = buf.getChannelData(0);
  const w0 = 2 * Math.PI * hz / sr, cs = Math.cos(w0), al = Math.sin(w0) / (2 * Math.pow(10, 1 / 20));
  const a0 = 1 + al, b0 = (1 + cs) / 2 / a0, b1 = -(1 + cs) / a0, a1 = -2 * cs / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < src.length; i++) {
    const x = src[i], y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y;
  }
  noiseCache.set(key, buf);
  return buf;
}

function playHitSound(judgement, comboValue) {
  if (HIT_VOLUME <= 0) return;
  ensureAudio();
  const now = audioCtx.currentTime;
  const tier = getTier(comboValue);

  if (judgement === 'BAD') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.12);
    gain.gain.setValueAtTime(0.16 * HIT_VOLUME, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
    return;
  }

  const baseFreq = judgement === 'PERFECT' ? 2400
                 : judgement === 'GREAT'   ? 1800
                 : 1300;
  const freq = baseFreq * (1 + tier * 0.04);

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + 0.03);
  gain.gain.setValueAtTime(0.13 * HIT_VOLUME, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.055);

  const noise = audioCtx.createBufferSource();
  noise.buffer = getHiNoiseBuffer(0.02, 0.1, 3000);
  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0.06 * HIT_VOLUME, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
  noise.connect(noiseGain).connect(audioCtx.destination);
  noise.start(now);
}

function playMissSound() {
  ensureAudio();
  const now = audioCtx.currentTime;

  const osc1 = audioCtx.createOscillator();
  const gain1 = audioCtx.createGain();
  osc1.type = 'sawtooth';
  osc1.frequency.setValueAtTime(220, now);
  osc1.frequency.exponentialRampToValueAtTime(55, now + 0.45);
  gain1.gain.setValueAtTime(0.17, now);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
  osc1.connect(gain1).connect(audioCtx.destination);
  osc1.start(now);
  osc1.stop(now + 0.55);

  const osc2 = audioCtx.createOscillator();
  const gain2 = audioCtx.createGain();
  osc2.type = 'square';
  osc2.frequency.setValueAtTime(180, now);
  osc2.frequency.exponentialRampToValueAtTime(45, now + 0.45);
  gain2.gain.setValueAtTime(0.09, now);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
  osc2.connect(gain2).connect(audioCtx.destination);
  osc2.start(now);
  osc2.stop(now + 0.55);
}

function playGameOverSound() {
  ensureAudio();
  const now = audioCtx.currentTime;

  const seq = [440, 392, 349.23, 261.63];
  seq.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const t = now + i * 0.38;
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.75);
  });

  const bass = audioCtx.createOscillator();
  const bassGain = audioCtx.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(110, now);
  bass.frequency.exponentialRampToValueAtTime(50, now + 1.6);
  bassGain.gain.setValueAtTime(0.22, now);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
  bass.connect(bassGain).connect(audioCtx.destination);
  bass.start(now);
  bass.stop(now + 1.9);

  const chime = audioCtx.createOscillator();
  const chimeGain = audioCtx.createGain();
  chime.type = 'sine';
  chime.frequency.setValueAtTime(660, now + 1.5);
  chime.frequency.exponentialRampToValueAtTime(220, now + 2.5);
  chimeGain.gain.setValueAtTime(0.001, now + 1.5);
  chimeGain.gain.linearRampToValueAtTime(0.1, now + 1.55);
  chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 2.8);
  chime.connect(chimeGain).connect(audioCtx.destination);
  chime.start(now + 1.5);
  chime.stop(now + 2.9);
  // lapisan efek yang mengikuti animasi: hati retak, kartu menghantam, stempel menghantam
  if (!mdlReduced()) {
    try {
      uNoise({ at: 0.72, from: 4600, to: 700, dur: 0.24, vol: 0.13, q: 0.8 });
      uTone(1568, { at: 0.72, dur: 0.14, to: 392, vol: 0.05, type: 'triangle' });
      uNoise({ at: 1.41, type: 'lowpass', from: 1000, to: 120, dur: 0.2, vol: 0.16 });
      uTone(72, { at: 1.41, dur: 0.32, to: 40, vol: 0.26 });
      uNoise({ at: 2.0, type: 'lowpass', from: 700, to: 140, dur: 0.12, vol: 0.1 });
      uTone(96, { at: 2.0, dur: 0.2, to: 55, vol: 0.16 });
    } catch (e) {  }
  }
}

function playComboSound(comboValue) {
  ensureAudio();
  const now = audioCtx.currentTime;
  const tier = getTier(comboValue);

  const comp = audioCtx.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-18, now);
  comp.knee.setValueAtTime(20, now);
  comp.ratio.setValueAtTime(8, now);
  comp.attack.setValueAtTime(0.003, now);
  comp.release.setValueAtTime(0.2, now);
  comp.connect(audioCtx.destination);

  const master = audioCtx.createGain();
  master.gain.value = 1.5;
  master.connect(comp);

  const sub = audioCtx.createOscillator();
  const subGain = audioCtx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(70, now);
  sub.frequency.exponentialRampToValueAtTime(30, now + 0.7);
  subGain.gain.setValueAtTime(0.6 + tier * 0.08, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
  sub.connect(subGain).connect(master);
  sub.start(now);
  sub.stop(now + 0.95);

  const kickOsc = audioCtx.createOscillator();
  const kickGain = audioCtx.createGain();
  kickOsc.type = 'sine';
  kickOsc.frequency.setValueAtTime(180, now);
  kickOsc.frequency.exponentialRampToValueAtTime(45, now + 0.18);
  kickGain.gain.setValueAtTime(0.55 + tier * 0.05, now);
  kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  kickOsc.connect(kickGain).connect(master);
  kickOsc.start(now);
  kickOsc.stop(now + 0.32);

  const chords = comboValue >= 200 ? [880, 1100, 1320] :
                 comboValue >= 100 ? [880, 1100] :
                 [880, 1320];
  const chordVol = 0.26 + tier * 0.05;
  chords.forEach(freq => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(chordVol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + 0.75);
  });

  const arp = comboValue >= 200 ? [1760, 2200, 2640] :
              comboValue >= 100 ? [1320, 1760] :
              [1320];
  arp.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const t = now + 0.06 + i * 0.05;
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.45);
  });

  const noise = audioCtx.createBufferSource();
  noise.buffer = getNoiseBuffer(0.15, 0.2);
  const nGain = audioCtx.createGain();
  nGain.gain.setValueAtTime(0.28 + tier * 0.04, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  const nFilter = audioCtx.createBiquadFilter();
  nFilter.type = 'highpass';
  nFilter.frequency.value = 1200;
  noise.connect(nFilter).connect(nGain).connect(master);
  noise.start(now);

  if (tier >= 3) {
    for (let i = 0; i < tier - 1; i++) {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const t = now + 0.28 + i * 0.06;
      osc.type = 'sine';
      osc.frequency.value = 3000 + i * 300;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.3);
    }
  }
}

function playStampSound(grade) {
  ensureAudio();
  const now = audioCtx.currentTime;

  const thud = audioCtx.createOscillator();
  const thudGain = audioCtx.createGain();
  thud.type = 'sine';
  thud.frequency.setValueAtTime(170, now);
  thud.frequency.exponentialRampToValueAtTime(42, now + 0.25);
  thudGain.gain.setValueAtTime(0.5, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  thud.connect(thudGain).connect(audioCtx.destination);
  thud.start(now);
  thud.stop(now + 0.38);

  const noise = audioCtx.createBufferSource();
  noise.buffer = getNoiseBuffer(0.15, 0.2);
  const nGain = audioCtx.createGain();
  nGain.gain.setValueAtTime(0.18, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  const nFilter = audioCtx.createBiquadFilter();
  nFilter.type = 'lowpass';
  nFilter.frequency.value = 1800;
  noise.connect(nFilter).connect(nGain).connect(audioCtx.destination);
  noise.start(now);

  const notes = grade === 'SS' ? [784, 988, 1175, 1568, 1976]
              : grade === 'S' ? [784, 988, 1175, 1568]
              : grade === 'A' ? [659, 784, 988]
              : grade === 'B' ? [523, 659]
              : [];
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const t = now + 0.12 + i * 0.075;
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.55);
  });
}

function playRecordSound() {
  ensureAudio();
  const now = audioCtx.currentTime;
  [1046.5, 1318.5, 1568, 2093].forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const t = now + i * 0.07;
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.5);
  });
}

function playCountdownBeep(n) {
  ensureAudio();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = n === 1 ? 988 : 740;
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.16, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

function playUiClick() {
  ensureAudio();
  const now = audioCtx.currentTime;

  const osc1 = audioCtx.createOscillator();
  const gain1 = audioCtx.createGain();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(1800, now);
  osc1.frequency.exponentialRampToValueAtTime(1200, now + 0.012);
  gain1.gain.setValueAtTime(0.2, now);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
  osc1.connect(gain1).connect(audioCtx.destination);
  osc1.start(now);
  osc1.stop(now + 0.025);

  const osc2 = audioCtx.createOscillator();
  const gain2 = audioCtx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(900, now + 0.01);
  osc2.frequency.exponentialRampToValueAtTime(600, now + 0.045);
  gain2.gain.setValueAtTime(0.001, now + 0.01);
  gain2.gain.linearRampToValueAtTime(0.18, now + 0.015);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
  osc2.connect(gain2).connect(audioCtx.destination);
  osc2.start(now + 0.01);
  osc2.stop(now + 0.06);

  const noise = audioCtx.createBufferSource();
  noise.buffer = getNoiseBuffer(0.008, 0.15);
  const nGain = audioCtx.createGain();
  nGain.gain.setValueAtTime(0.1, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 4000;
  noise.connect(filter).connect(nGain).connect(audioCtx.destination);
  noise.start(now);
}

function playSongSelectSound() {
  ensureAudio();
  const now = audioCtx.currentTime;

  const bass = audioCtx.createOscillator();
  const bassGain = audioCtx.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(150, now);
  bass.frequency.exponentialRampToValueAtTime(70, now + 0.15);
  bassGain.gain.setValueAtTime(0.2, now);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  bass.connect(bassGain).connect(audioCtx.destination);
  bass.start(now);
  bass.stop(now + 0.24);

  const whoosh = audioCtx.createOscillator();
  const whooshGain = audioCtx.createGain();
  whoosh.type = 'sawtooth';
  whoosh.frequency.setValueAtTime(180, now);
  whoosh.frequency.exponentialRampToValueAtTime(900, now + 0.1);
  whooshGain.gain.setValueAtTime(0.07, now);
  whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(800, now);
  lp.frequency.exponentialRampToValueAtTime(3000, now + 0.1);
  whoosh.connect(lp).connect(whooshGain).connect(audioCtx.destination);
  whoosh.start(now);
  whoosh.stop(now + 0.13);

  const seq = [523.25, 659.25, 783.99];
  seq.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const t = now + 0.09 + i * 0.045;
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.42);
  });
}
