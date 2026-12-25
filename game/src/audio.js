// All sound is synthesized with WebAudio: lantern chimes, a beacon chord,
// birdsong by day, crickets at dusk, soft rain. No audio files, no network.

export function createAudio() {
  let ctx = null, master = null, ambienceTimer = 0;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      return true;
    } catch { return false; }
  }
  function tone(freq, { type = 'sine', dur = 0.4, gain = 0.16, slide = 0, delay = 0 } = {}) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function noise({ dur = 0.5, gain = 0.08, freq = 800, delay = 0 } = {}) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(t0);
  }
  return {
    unlock: ensure,
    blip() { tone(660, { dur: 0.14, gain: 0.08, slide: 160 }); },
    chime() { tone(1318, { dur: 0.7, gain: 0.11 }); tone(1975, { dur: 0.9, gain: 0.06, delay: 0.07 }); },
    beacon() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, { type: 'triangle', dur: 1.6, gain: 0.15, delay: i * 0.13 }));
      noise({ dur: 1.1, gain: 0.035, freq: 3200, delay: 0.1 });
    },
    splash() { noise({ dur: 0.55, gain: 0.12, freq: 620 }); },
    neigh() { tone(880, { type: 'sawtooth', dur: 0.42, gain: 0.045, slide: -420 }); },
    // Gentle generative ambience, called once a second from the main loop.
    ambience(daylight, raining) {
      if (!ctx || ctx.state !== 'running') return;
      ambienceTimer -= 1;
      if (ambienceTimer > 0) return;
      ambienceTimer = 2 + Math.random() * 3;
      if (raining) { noise({ dur: 2.6, gain: 0.028, freq: 1400 }); return; }
      if (daylight > 0.55 && Math.random() < 0.75) {
        const base = 2100 + Math.random() * 900;
        tone(base, { dur: 0.16, gain: 0.028, slide: 500 });
        tone(base * 1.12, { dur: 0.13, gain: 0.024, slide: -350, delay: 0.17 });
      } else if (daylight < 0.45) {
        for (let i = 0; i < 3; i++) tone(4300, { dur: 0.07, gain: 0.016, delay: i * 0.13 });
      }
      if (Math.random() < 0.3) tone(196, { type: 'triangle', dur: 2.8, gain: 0.03 });
    },
  };
}
