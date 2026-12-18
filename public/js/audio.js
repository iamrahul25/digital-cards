// Synthesized Christmas audio — no audio files needed.
window.Sound = (() => {
  let ctx, master, musicGain, sfxGain, noiseBuf, timer = null, nextNote = 0, noteIdx = 0;
  let muted = localStorage.getItem('xmas-muted') === '1';
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.3;
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.75;
    const rev = ctx.createConvolver(); rev.buffer = impulse(2.4);
    const revGain = ctx.createGain(); revGain.gain.value = 0.28;
    [musicGain, sfxGain].forEach(g => { g.connect(master); g.connect(rev); });
    rev.connect(revGain); revGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function impulse(sec) {
    const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return b;
  }

  function env(g, t, vol, dur, attack = 0.005) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  function osc(type, freq, t, dur, vol, dest, freqEnd) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    env(g, t, vol, dur); o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // Music-box / glockenspiel bell
  function bell(freq, t, dur = 1.2, vol = 0.22, dest = sfxGain) {
    osc('sine', freq, t, dur, vol, dest);
    osc('sine', freq * 2.756, t, dur * 0.35, vol * 0.28, dest);
    osc('sine', freq * 5.404, t, dur * 0.12, vol * 0.1, dest);
  }

  function noise(t, dur, { type = 'bandpass', freq = 1000, q = 1, vol = 0.3, attack = 0.003, freqEnd } = {}) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = ctx.createGain(); env(g, t, vol, dur, attack);
    s.connect(f); f.connect(g); g.connect(sfxGain);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  // ---------- Sound effects ----------
  const sfx = {
    pop() {
      const t = ctx.currentTime;
      osc('sine', 190, t, 0.25, 0.9, sfxGain, 38);
      noise(t, 0.14, { freq: 1600, q: 0.6, vol: 0.7 });
      noise(t, 0.5, { type: 'highpass', freq: 5000, vol: 0.12, attack: 0.02 });
      for (let i = 0; i < 26; i++) noise(t + 0.08 + Math.random() * 0.9, 0.03, { type: 'highpass', freq: 3000 + Math.random() * 4000, vol: 0.05 + Math.random() * 0.08 });
      sfx.chime(0.15);
    },
    chime(delay = 0) {
      const t = ctx.currentTime + delay;
      [84, 88, 91, 96, 100].forEach((m, i) => bell(mtof(m), t + i * 0.07, 1.6, 0.13));
    },
    sparkle() {
      const t = ctx.currentTime, pent = [86, 88, 91, 93, 96, 98, 100];
      for (let i = 0; i < 6; i++) bell(mtof(pent[(Math.random() * pent.length) | 0]), t + i * 0.045, 0.7, 0.06);
    },
    light(i = 0) {
      const scale = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
      bell(mtof(scale[i % scale.length]), ctx.currentTime, 0.9, 0.08);
    },
    jingle() {
      const t = ctx.currentTime;
      for (let i = 0; i < 10; i++) {
        const tt = t + i * 0.035 + Math.random() * 0.03;
        noise(tt, 0.09, { type: 'highpass', freq: 6000, vol: 0.12 });
        osc('sine', 2800 + Math.random() * 3000, tt, 0.18, 0.025, sfxGain);
      }
    },
    whoosh() {
      noise(ctx.currentTime, 0.45, { freq: 300, freqEnd: 2600, q: 0.8, vol: 0.22, attack: 0.08 });
    },
    boom() {
      const t = ctx.currentTime;
      noise(t, 1.4, { type: 'lowpass', freq: 500, freqEnd: 120, vol: 0.35 });
      osc('sine', 90, t, 0.6, 0.35, sfxGain, 30);
      for (let i = 0; i < 14; i++) noise(t + 0.25 + Math.random() * 1.1, 0.03, { type: 'highpass', freq: 4000, vol: 0.04 });
    },
    whistle() {
      const t = ctx.currentTime;
      osc('sine', 900, t, 0.7, 0.025, sfxGain, 2200);
    },
    crack() {
      const t = ctx.currentTime;
      noise(t, 0.06, { type: 'highpass', freq: 1500, vol: 0.5 });
      noise(t + 0.07, 0.05, { type: 'highpass', freq: 2200, vol: 0.35 });
    },
    paper() {
      const t = ctx.currentTime;
      for (let i = 0; i < 5; i++) noise(t + i * 0.06, 0.12, { type: 'bandpass', freq: 2500 + Math.random() * 2500, q: 0.5, vol: 0.08 });
    },
    tick() { noise(ctx.currentTime, 0.02, { type: 'highpass', freq: 4000, vol: 0.03 }); },
    swipe() { noise(ctx.currentTime, 0.3, { freq: 1800, freqEnd: 500, q: 0.7, vol: 0.14, attack: 0.03 }); },
  };

  // ---------- Music: a music-box "Jingle Bells" (public domain) ----------
  const BEAT = 0.34;
  const MEL = [
    [76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],
    [77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[76,1],[74,1],[74,1],[76,1],[74,2],[79,2],
    [76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],
    [77,1],[77,1],[77,1],[77,1],[77,1],[76,1],[76,1],[76,.5],[76,.5],[79,1],[79,1],[77,1],[74,1],[72,4],
  ];
  const CHORDS = [48,48,48,48,53,48,50,43,48,48,48,48,53,48,43,48]; // one per bar
  const MAJOR7 = { 50: [0, 4, 7], 43: [0, 4, 7, 10] };
  const events = (() => {
    const ev = []; let b = 0;
    MEL.forEach(([m, d]) => { ev.push({ b, m, d, kind: 'mel' }); b += d; });
    CHORDS.forEach((root, bar) => {
      const ints = MAJOR7[root] || [0, 4, 7];
      ev.push({ b: bar * 4, m: root, kind: 'bass' });
      ev.push({ b: bar * 4 + 2, m: root + 7, kind: 'bass' });
      ints.forEach((iv, k) => ev.push({ b: bar * 4 + 1 + k * 0.02, m: root + 24 + iv, kind: 'pad' }));
      ints.forEach((iv, k) => ev.push({ b: bar * 4 + 3 + k * 0.02, m: root + 24 + iv, kind: 'pad' }));
      for (let q = 0; q < 4; q++) ev.push({ b: bar * 4 + q + 0.5, kind: 'shaker' });
    });
    return ev.sort((a, c) => a.b - c.b);
  })();
  const LOOP_BEATS = 64;
  let loopStart = 0;

  function schedule() {
    const ahead = ctx.currentTime + 0.25;
    while (true) {
      const e = events[noteIdx];
      const t = loopStart + e.b * BEAT;
      if (t > ahead) break;
      if (t >= ctx.currentTime - 0.05) {
        if (e.kind === 'mel') bell(mtof(e.m), t, Math.max(0.6, e.d * BEAT * 2.2), 0.2, musicGain);
        else if (e.kind === 'bass') { osc('triangle', mtof(e.m), t, 0.6, 0.16, musicGain); }
        else if (e.kind === 'pad') bell(mtof(e.m), t, 0.9, 0.035, musicGain);
        else if (e.kind === 'shaker') {
          const s = ctx.createBufferSource(); s.buffer = noiseBuf;
          const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
          const g = ctx.createGain(); env(g, t, 0.05, 0.07, 0.004);
          s.connect(f); f.connect(g); g.connect(musicGain); s.start(t, Math.random()); s.stop(t + 0.1);
        }
      }
      noteIdx++;
      if (noteIdx >= events.length) { noteIdx = 0; loopStart += LOOP_BEATS * BEAT + BEAT * 2; }
    }
  }

  return {
    init,
    get muted() { return muted; },
    play(name, ...args) { if (!ctx || muted) return; try { sfx[name] && sfx[name](...args); } catch (e) { /* ignore */ } },
    startMusic() {
      if (!ctx || timer) return;
      noteIdx = 0; loopStart = ctx.currentTime + 0.3;
      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.setValueAtTime(0.3, ctx.currentTime);
      timer = setInterval(schedule, 60);
    },
    stopMusic() { clearInterval(timer); timer = null; },
    toggleMute() {
      muted = !muted; localStorage.setItem('xmas-muted', muted ? '1' : '0');
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.05);
      return muted;
    },
  };
})();
