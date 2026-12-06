// audio.js — every sound in the game, synthesized with WebAudio. No audio files:
// a click blip, a pickup chime, a talk blip, a crank ratchet, the lamp's warm
// whoosh, and a low sea pad under the night. M toggles mute.

export function createAudio() {
  const state = { context: null, muted: false, padNodes: null };

  function ensureContext() {
    if (state.context) return state.context;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    state.context = new Ctor();
    return state.context;
  }

  // Unlock audio on the first user gesture; browsers block sound before one.
  function unlock() {
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, durationMs, type, gainValue, whenMs = 0, slideTo = null) {
    if (state.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + whenMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + durationMs / 1000);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationMs / 1000 + 0.05);
  }

  // Filtered noise for the lamp whoosh and the sea.
  function noise(durationMs, gainValue, filterFreq, whenMs = 0) {
    if (state.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + whenMs / 1000;
    const length = Math.max(1, Math.floor((ctx.sampleRate * durationMs) / 1000));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
    source.stop(start + durationMs / 1000 + 0.05);
  }

  const api = {
    unlock,
    toggleMute() {
      state.muted = !state.muted;
      if (state.muted) api.stopPad();
      else api.startPad();
      return state.muted;
    },
    get muted() {
      return state.muted;
    },
    click() {
      tone(660, 70, 'triangle', 0.12);
    },
    hover() {
      tone(880, 40, 'sine', 0.04);
    },
    pickup() {
      tone(523, 120, 'sine', 0.14);
      tone(784, 160, 'sine', 0.14, 90);
      tone(1047, 220, 'sine', 0.12, 180);
    },
    talk() {
      tone(392, 90, 'triangle', 0.10);
      tone(494, 110, 'triangle', 0.09, 100);
    },
    unlockChest() {
      tone(220, 90, 'square', 0.07);
      tone(330, 120, 'square', 0.07, 110);
      tone(440, 160, 'square', 0.06, 230);
    },
    pourOil() {
      noise(700, 0.10, 900);
      tone(300, 500, 'sine', 0.05, 100, 180);
    },
    crank() {
      for (let i = 0; i < 6; i++) tone(180 + i * 24, 60, 'square', 0.08, i * 110);
      noise(500, 0.08, 600, 500);
    },
    lampLit() {
      noise(1400, 0.12, 2400);
      tone(262, 500, 'sine', 0.12, 0, 523);
      tone(392, 700, 'sine', 0.10, 150, 784);
      tone(523, 900, 'sine', 0.10, 300);
    },
    denied() {
      tone(196, 140, 'sawtooth', 0.06);
      tone(155, 200, 'sawtooth', 0.06, 130);
    },
    win() {
      const notes = [523, 659, 784, 1047, 1319];
      notes.forEach((freq, i) => tone(freq, 420, 'sine', 0.12, i * 160));
    },
    startPad() {
      if (state.muted || state.padNodes) return;
      const ctx = ensureContext();
      if (!ctx) return;
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const gain = ctx.createGain();
      gain.gain.value = 0.035;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.015;
      lfo.connect(lfoGain).connect(gain.gain);
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();
      lfo.start();
      state.padNodes = { source, lfo };
    },
    stopPad() {
      if (!state.padNodes) return;
      try {
        state.padNodes.source.stop();
        state.padNodes.lfo.stop();
      } catch {
        // Already stopped.
      }
      state.padNodes = null;
    },
  };
  return api;
}
