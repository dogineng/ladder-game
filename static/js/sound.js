/**
 * Web Audio API sound effects & celebratory fanfare synthesizer.
 * Zero external audio files required — works reliably offline and in VS Code.
 */
const SoundEngine = (() => {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, startOffset, duration, type = "triangle", gainPeak = 0.12) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + startOffset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playStepSound(stepIndex = 0) {
    if (muted) return;
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33];
    const freq = scale[stepIndex % scale.length];
    playTone(freq, 0, 0.075, "sine", 0.06);
  }

  function playCrossSound() {
    if (muted) return;
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  function playConfettiPop() {
    const audio = ensureContext();
    if (!audio) return;

    const bufferSize = Math.floor(audio.sampleRate * 0.16);
    const buffer = audio.createBuffer(1, bufferSize, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    const noise = audio.createBufferSource();
    noise.buffer = buffer;

    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, audio.currentTime);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.22, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    noise.start();
  }

  function playFanfare() {
    if (muted) return;
    const audio = ensureContext();
    if (!audio) return;

    // 1. Confetti pop burst
    playConfettiPop();

    // 2. Classic triumphant brass-style fanfare: C5 - C5 - C5 - E5 - G5 - C6!
    const notes = [
      { freq: 523.25, offset: 0.02, dur: 0.14, gain: 0.14 },
      { freq: 523.25, offset: 0.17, dur: 0.14, gain: 0.14 },
      { freq: 523.25, offset: 0.32, dur: 0.14, gain: 0.14 },
      { freq: 659.25, offset: 0.48, dur: 0.22, gain: 0.16 },
      { freq: 783.99, offset: 0.72, dur: 0.22, gain: 0.17 },
      { freq: 1046.5, offset: 0.96, dur: 0.72, gain: 0.2 },
    ];

    notes.forEach(({ freq, offset, dur, gain }) => {
      // Layer warm sawtooth + bright triangle for brassy richness
      playTone(freq, offset, dur, "triangle", gain);
      playTone(freq * 0.5, offset, dur, "sawtooth", gain * 0.45);
    });

    // 3. Final chord harmony (C5 + E5 + G5 + C6) + sparkle chimes
    playTone(523.25, 0.96, 0.72, "sine", 0.1);
    playTone(659.25, 0.96, 0.72, "sine", 0.1);
    playTone(783.99, 0.96, 0.72, "sine", 0.1);

    const sparkles = [1318.5, 1567.98, 2093.0];
    sparkles.forEach((f, idx) => {
      playTone(f, 1.15 + idx * 0.08, 0.35, "sine", 0.07);
    });
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
  }

  function isMuted() {
    return muted;
  }

  return {
    playStepSound,
    playCrossSound,
    playFanfare,
    playConfettiPop,
    setMuted,
    isMuted,
  };
})();
