(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };

  Icons.mount();

  // ======================================================================
  // Atmosphere: stars, bokeh with parallax, snow, overlay fx
  // ======================================================================
  const starsEl = $('#stars');
  for (let i = 0; i < 120; i++) {
    const s = document.createElement('i'), z = Math.random();
    s.style.cssText = `left:${rand(0, 100)}%;top:${rand(0, 70)}%;--d:${rand(2.5, 6).toFixed(2)}s;--delay:${rand(0, 6).toFixed(2)}s;width:${1 + z * 2.2}px;height:${1 + z * 2.2}px;opacity:${(0.1 + z * 0.3).toFixed(2)}`;
    starsEl.appendChild(s);
  }
  const snow = Snow($('#snow'), { density: 0.9 });
  FX.init($('#fx'));

  // parallax (pointer + device tilt) -> CSS vars + bokeh offset
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', e => { par.tx = (e.clientX / innerWidth - 0.5) * 2; par.ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  window.addEventListener('deviceorientation', e => { if (e.gamma == null) return; par.tx = Math.max(-1, Math.min(1, e.gamma / 30)); par.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); }, { passive: true });

  // Bokeh: out-of-focus warm lights with depth parallax
  (function bokeh() {
    const c = $('#bokeh'), g = c.getContext('2d');
    let W, H, lights = [];
    const sprite = (color, ring) => {
      const s = document.createElement('canvas'); s.width = s.height = 128; const x = s.getContext('2d');
      const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, color + 'ee'); gr.addColorStop(0.55, color + 'aa'); gr.addColorStop(0.86, color + (ring ? 'cc' : '55')); gr.addColorStop(0.93, color + (ring ? '55' : '22')); gr.addColorStop(1, color + '00');
      x.fillStyle = gr; x.beginPath(); x.arc(64, 64, 64, 0, 6.283); x.fill();
      return s;
    };
    const COLS = ['#ffb24a', '#ffd27a', '#ff8a5b', '#e9c46a', '#ff6b6b', '#ffe3b0', '#9fd4ff', '#8fd3c7'];
    const sprites = COLS.map(col => [sprite(col, false), sprite(col, true)]);
    const resize = () => {
      W = innerWidth; H = innerHeight; c.width = W; c.height = H; // DPR 1: it is blur anyway
      const n = Math.round(Math.min(44, (W * H) / 22000));
      lights = Array.from({ length: n }, () => {
        const z = Math.random(); const ci = Math.random() < 0.8 ? (Math.random() * 6) | 0 : 6 + ((Math.random() * 2) | 0);
        return { x: rand(0, W), y: rand(0, H), z, r: 12 + z * 70 + rand(0, 14), a: 0.06 + (1 - z) * 0.16 + Math.random() * 0.08, sp: sprites[ci][Math.random() < 0.5 ? 1 : 0], vx: rand(-0.08, 0.08), vy: rand(-0.14, -0.03), ph: rand(0, 6.28), fs: rand(0.3, 1) };
      });
    };
    resize(); window.addEventListener('resize', resize);
    let t = 0;
    (function loop() {
      t += 0.004;
      par.x += (par.tx - par.x) * 0.04; par.y += (par.ty - par.y) * 0.04;
      document.documentElement.style.setProperty('--px', par.x.toFixed(3));
      document.documentElement.style.setProperty('--py', par.y.toFixed(3));
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        l.x += l.vx + Math.sin(t * 2 + l.ph) * 0.05; l.y += l.vy;
        if (l.y < -l.r * 2) { l.y = H + l.r; l.x = rand(0, W); } if (l.x < -l.r * 2) l.x = W + l.r; else if (l.x > W + l.r * 2) l.x = -l.r;
        const px = par.x * (10 + l.z * 50), py = par.y * (6 + l.z * 30);
        const flick = 0.75 + 0.25 * Math.sin(t * 6 * l.fs + l.ph);
        g.globalAlpha = l.a * flick;
        const s = l.r * 2;
        g.drawImage(l.sp, l.x - l.r + px, l.y - l.r + py, s, s);
      }
      g.globalAlpha = 1;
      requestAnimationFrame(loop);
    })();
  })();

  // mute
  const muteBtn = $('#mute');
  const muteIcon = () => muteBtn.classList.toggle('muted', !!Sound.muted);
  muteIcon();
  muteBtn.addEventListener('click', e => { e.stopPropagation(); Sound.init(); Sound.toggleMute(); muteIcon(); });

  let started = false;
  document.addEventListener('pointerdown', e => { if (started && !e.target.closest('button,a')) FX.sparkle(e.clientX, e.clientY, 5); });

  // magnetic buttons (fine pointers only)
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    document.addEventListener('pointermove', e => {
      const b = e.target.closest('.btn');
      $$('.btn.mag-on').forEach(x => { if (x !== b) { x.classList.remove('mag-on'); x.style.transform = ''; } });
      if (!b) return;
      const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.classList.add('mag-on'); b.style.transform = `translate(${dx * 0.18}px, ${dy * 0.28}px) scale(1.04)`;
    });
  }

  // helpers
  const setTitle = async (el, text) => { el.classList.add('swap'); await sleep(420); el.textContent = text; el.classList.remove('swap'); };
  const chars = (el, delay = 0) => {
    const text = el.textContent; el.textContent = ''; el.classList.add('chars');
    [...text].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch; s.style.setProperty('--i', i); s.style.setProperty('--d', delay + 'ms'); el.appendChild(s); });
  };

  // ======================================================================
  // Data
  // ======================================================================
  const REL = {
    love:    { salute: 'My dearest', signoff: 'Forever yours,', mem: 'Our little forever moments', hearts: true, done: 'Every one of these, with you' },
    friend:  { salute: 'Dear', signoff: 'Your friend, always,', mem: 'Our best memories', done: 'Every one of these, with you' },
    family:  { salute: 'Dearest', signoff: 'With all my love,', mem: 'Moments that make us family', done: 'Every one of these, together' },
    special: { salute: 'Dear', signoff: 'Warmly,', mem: 'Memories worth keeping', hearts: true, done: 'Every one of these, with you' },
    self:    { salute: 'Dear', signoff: 'With love, from me to me,', mem: 'My favourite moments', done: 'A year worth celebrating' },
  };
  let card, rel, order = [], cur = -1;
  const id = new URLSearchParams(location.search).get('id') || 'demo';

  const packed = location.hash.startsWith('#c=') ? location.hash.slice(3) : '';
  const load = packed ? CardLink.decode(packed)
    : id === 'demo' ? Promise.resolve(window.DEMO_CARD)
    : window.CARD_SERVER ? fetch('api/cards/' + encodeURIComponent(id)).then(r => (r.ok ? r.json() : Promise.reject()))
    : Promise.reject();
  load
    .then(data => { card = data; setup(); })
    .catch(() => show('s-missing'));

  function setup() {
    rel = REL[card.relation] || REL.love;
    card.headline = card.headline || `Merry Christmas, ${card.to}!`;
    card.finale = card.finale || 'Wishing you a Christmas as wonderful as you are.';
    $$('[data-bind]').forEach(el => (el.textContent = card[el.dataset.bind] || ''));
    document.title = `A Christmas surprise for ${card.to}`;
    $('#mem-title').textContent = rel.mem;
    $('#salute').textContent = `${rel.salute} ${card.to},`;
    $('#signoff').textContent = rel.signoff;
    const sealBtn = $('#seal');
    if (card.relation === 'love') sealBtn.classList.remove('initial');
    else { sealBtn.classList.add('initial'); $('#seal-letter').textContent = (card.from.trim()[0] || 'C').toUpperCase(); }
    // brass plate: fit long names
    const plate = $('#plate-text');
    try { if (plate.getComputedTextLength() > 118) { plate.setAttribute('textLength', 118); plate.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } } catch {}
    if (rel.hearts) {
      const h = document.createElement('div'); h.className = 'sticker-heart'; h.appendChild(Icons.el('heart', { size: 66, sticker: true, tilt: -8 }));
      $('.finale-msg').after(h);
    }

    order = ['s-intro', 's-globe', 's-tree', 's-gift'];
    if (card.photos && card.photos.length) order.push('s-memories');
    if (card.letter && card.letter.trim()) order.push('s-letter');
    order.push('s-finale');

    const prog = $('#progress');
    order.slice(1).forEach(() => prog.appendChild(document.createElement('i')));
    (card.photos || []).forEach(p => { const im = new Image(); im.src = p.src; });
    show('s-intro'); cur = 0;
    const jump = new URLSearchParams(location.search).get('jump');
    if (jump && order.includes(jump)) { started = true; cur = order.indexOf(jump); $('#progress').classList.add('show'); setTimeout(() => show(jump), 50); }
  }

  // ======================================================================
  // Scene engine
  // ======================================================================
  const enter = {};
  function show(sceneId) {
    const prev = $('.scene.active');
    if (prev) {
      prev.classList.add('leaving'); prev.classList.remove('active'); setTimeout(() => prev.classList.remove('leaving'), 1100);
      const sw = $('#sweep'); sw.classList.remove('go'); void sw.offsetWidth; sw.classList.add('go');
    }
    const next = $('#' + sceneId);
    next.scrollTop = 0;
    next.classList.add('active');
    const i = order.indexOf(sceneId);
    $$('#progress i').forEach((d, k) => { d.className = k + 1 < i ? 'done' : k + 1 === i ? 'cur' : ''; });
    enter[sceneId] && enter[sceneId]();
  }
  function goNext() {
    if (cur >= order.length - 1) return;
    cur++; Sound.play('whoosh'); snow.gust(2.5); show(order[cur]);
  }
  $$('[data-next]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); FX.sparkle(...center(b), 16); goNext(); }));
  const reveal = sel => $(sel).classList.add('show');

  // ======================================================================
  // Intro
  // ======================================================================
  $('#start').addEventListener('click', e => {
    Sound.init(); Sound.startMusic(); Sound.play('chime');
    started = true;
    FX.burst(...center(e.currentTarget), 90);
    snow.gust(5);
    $('#progress').classList.add('show');
    setTimeout(goNext, 400);
  });

  // ======================================================================
  // Snow globe
  // ======================================================================
  enter['s-globe'] = () => {
    enter['s-globe'] = null;
    const wrap = $('#globe'), canvas = $('#globe-snow'), g = canvas.getContext('2d');
    let W, H, R, shakes = 0, lastShake = 0, magic = false, swirl = 0, swirlDir = 1;
    const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return c; })();
    const gold = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.3, 'rgba(255,215,130,.9)'); gr.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return c; })();
    const resize = () => { W = canvas.clientWidth; H = canvas.clientHeight; R = W / 2; canvas.width = W * DPR; canvas.height = H * DPR; g.setTransform(DPR, 0, 0, DPR, 0, 0); };
    resize(); window.addEventListener('resize', resize);
    // ground: snow surface inside the globe (matches the SVG front mound)
    const ground = x => { const u = (x - W / 2) / (W / 2); return H * (0.76 + 0.1 * u * u); };
    const ps = Array.from({ length: 300 }, () => {
      const a = rand(0, Math.PI * 2), d = Math.sqrt(Math.random()) * R * 0.9, z = Math.random();
      return { x: W / 2 + Math.cos(a) * d, y: H * 0.45 + Math.sin(a) * d * 0.7, vx: rand(-0.3, 0.3), vy: rand(0, 0.5), z, r: 0.6 + z * 2.4, ph: rand(0, 6), gold: Math.random() < 0.14, settled: false };
    });
    const stir = (p) => { swirl = p * 0.9; swirlDir = Math.random() < 0.5 ? -1 : 1; ps.forEach(s => { s.settled = false; s.vx = rand(-1, 1) * p; s.vy = rand(-2.2, 0.1) * p * (0.6 + s.z * 0.6); }); };

    const scene = $('#s-globe');
    let t = 0;
    (function loop() {
      if (!scene.classList.contains('active')) return;
      t += 0.02; swirl *= 0.975;
      g.clearRect(0, 0, W, H);
      for (const s of ps) {
        if (!s.settled) {
          const dx = s.x - W / 2, dy = s.y - H / 2, d = Math.hypot(dx, dy) || 1;
          if (swirl > 0.02) { const k = swirl * (1 - d / R) * 0.12; s.vx += -dy / d * k * swirlDir; s.vy += dx / d * k * swirlDir - swirl * 0.01; }
          s.vy = Math.min(s.vy + 0.012 + s.z * 0.01, 0.35 + s.z * 0.45);
          s.vx *= 0.985;
          s.x += s.vx + Math.sin(t * 2 + s.ph) * (0.15 + s.z * 0.2); s.y += s.vy;
          const d2 = Math.hypot(s.x - W / 2, s.y - H / 2);
          if (d2 > R - 3) { const ddx = s.x - W / 2, ddy = s.y - H / 2; s.x = W / 2 + ddx / d2 * (R - 3); s.y = H / 2 + ddy / d2 * (R - 3); s.vx *= -0.45; s.vy *= 0.5; }
          if (s.y >= ground(s.x) && s.vy > 0) { s.y = ground(s.x) + rand(0, 4); s.settled = true; }
        }
        const isGold = s.gold && magic;
        g.globalAlpha = (s.settled ? 0.85 : 0.5 + s.z * 0.5) * (isGold ? 1 : 1);
        if (s.z > 0.55 || isGold) { const sz = s.r * (isGold ? 4.5 : 3.2); g.drawImage(isGold ? gold : soft, s.x - sz / 2, s.y - sz / 2, sz, sz); }
        else { g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill(); }
      }
      g.globalAlpha = 1;
      requestAnimationFrame(loop);
    })();

    const hintText = $('#globe-hint-text'), count = $('#globe-count');
    const shake = () => {
      const now = Date.now(); if (now - lastShake < 450) return; lastShake = now;
      wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake');
      Sound.play('jingle'); stir(magic ? 3 : 2.4 + shakes * 0.5); snow.gust(3);
      if (magic) return;
      shakes++;
      count.textContent = shakes < 3 ? `${shakes} / 3` : '';
      hintText.textContent = shakes === 1 ? 'Again — shake it harder' : shakes === 2 ? 'One more time…' : '';
      if (shakes >= 3) setTimeout(makeMagic, 700);
    };
    const makeMagic = () => {
      magic = true; wrap.classList.add('magic');
      Sound.play('chime'); setTimeout(() => Sound.play('sparkle'), 400);
      const [cx, cy] = center($('.globe'));
      for (let i = 0; i < 7; i++) setTimeout(() => FX.sparkle(cx + rand(-130, 130), cy + rand(-130, 130), 10), i * 140);
      FX.burst(cx, cy, 40, ['#ffe9b8', '#fff6dd', '#e9c46a']);
      setTitle($('#globe-title'), 'Can you feel the magic?');
      $('#globe-hint').style.opacity = 0;
      reveal('#globe-line');
      setTimeout(() => reveal('#s-globe .next'), 1500);
    };
    count.textContent = '0 / 3';
    let down = null;
    wrap.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; shake(); });
    wrap.addEventListener('pointermove', e => { if (!down) return; if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 60) { down = [e.clientX, e.clientY]; shake(); } });
    window.addEventListener('pointerup', () => (down = null));
    window.addEventListener('devicemotion', e => {
      const a = e.accelerationIncludingGravity; if (!a || !scene.classList.contains('active')) return;
      if (Math.abs(a.x) + Math.abs(a.y) + Math.abs(a.z) > 32) shake();
    });
  };

  // ======================================================================
  // Tree — procedurally drawn, layered fir with needle texture, lights, glass ornaments
  // ======================================================================
  enter['s-tree'] = () => {
    enter['s-tree'] = null;
    const svg = $('#tree');
    const el = (tag, attrs, parent = svg) => svgEl(tag, attrs, parent);
    const defs = el('defs', {});
    const grad = (id, stops, type = 'linearGradient', extra = {}) => { const gr = el(type, { id, ...extra }, defs); stops.forEach(([o, c, op]) => el('stop', { offset: o, 'stop-color': c, ...(op != null ? { 'stop-opacity': op } : {}) }, gr)); };
    grad('t-leaf', [[0, '#63b57a'], [0.22, '#2f8552'], [0.6, '#185c3c'], [1, '#07301f']], 'linearGradient', { x1: 0, y1: 0, x2: 0, y2: 1 });
    grad('t-light', [[0, '#fff0c8', 0.34], [0.42, '#ffffff', 0], [1, '#000000', 0.5]], 'linearGradient', { x1: 0, y1: 0, x2: 1, y2: 0.2 });
    grad('t-trunk', [[0, '#2a1409'], [0.3, '#5a3418'], [0.55, '#6e4320'], [1, '#1d0d05']], 'linearGradient', { x1: 0, y1: 0, x2: 1, y2: 0 });
    grad('t-tinsel', [[0, '#8a5f17'], [0.3, '#f3dfae'], [0.5, '#fff6dd'], [0.7, '#e9c46a'], [1, '#8a5f17']], 'linearGradient', { x1: 0, y1: 0, x2: 1, y2: 0 });
    grad('t-starG', [[0, '#fff9e6'], [0.45, '#ffd98a'], [1, '#c9962c']], 'linearGradient', { x1: 0, y1: 0, x2: 0.6, y2: 1 });
    grad('t-starGlow', [[0, '#fff6dd', 0.95], [0.25, '#ffd98a', 0.55], [0.6, '#ffb547', 0.12], [1, '#ffb547', 0]], 'radialGradient');
    grad('t-ornGlow', [[0, '#fff6dd', 0.8], [0.5, '#ffd98a', 0.25], [1, '#ffd98a', 0]], 'radialGradient');
    grad('t-snowCap', [[0, '#ffffff'], [1, '#dfe8f5']], 'linearGradient', { x1: 0, y1: 0, x2: 0, y2: 1 });
    const BULB = { amber: '#ffb547', gold: '#ffd98a', red: '#ff5d5d', warm: '#fff1d6', green: '#9ee6a8', ice: '#9fd4ff' };
    Object.entries(BULB).forEach(([k, c]) => grad('halo-' + k, [[0, c, 0.9], [0.3, c, 0.45], [1, c, 0]], 'radialGradient'));
    const ORN = {
      burgundy: ['#ffb9b0', '#c43a48', '#6e0d18', '#2a050b'], gold: ['#fff7d6', '#f1cf72', '#9c6b14', '#4a2f08'], cream: ['#ffffff', '#f3e9d4', '#b7a27a', '#6b5a3b'],
      pine: ['#c7f0d6', '#2f8a5c', '#0e3b2c', '#041a11'], ice: ['#ffffff', '#bfe6ff', '#5c9fd6', '#1e3f66'], rose: ['#ffe1ea', '#e58aa2', '#8a2e4a', '#3b0f1f'],
    };
    Object.entries(ORN).forEach(([k, [a, b, c, d]]) => grad('orn-' + k, [[0, a], [0.18, b], [0.72, c], [1, d]], 'radialGradient', { cx: '.34', cy: '.3', r: '.8' }));
    // filters
    const fNeedle = el('filter', { id: 'f-needle', x: '-6%', y: '-6%', width: '112%', height: '112%', 'color-interpolation-filters': 'sRGB' }, defs);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.14 0.6', numOctaves: 3, seed: 7, result: 'n' }, fNeedle);
    el('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 9, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' }, fNeedle);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.05 0.28', numOctaves: 3, seed: 2, result: 'g' }, fNeedle);
    el('feColorMatrix', { in: 'g', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 -0.16', result: 'ga' }, fNeedle);
    el('feComposite', { in: 'ga', in2: 'd', operator: 'in', result: 'gi' }, fNeedle);
    el('feBlend', { in: 'gi', in2: 'd', mode: 'multiply' }, fNeedle);
    const fShadow = el('filter', { id: 'f-shadow', x: '-10%', y: '-30%', width: '120%', height: '170%' }, defs); el('feGaussianBlur', { stdDeviation: 4 }, fShadow);
    const fSoft = el('filter', { id: 'f-soft', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs); el('feGaussianBlur', { stdDeviation: 0.7 }, fSoft);
    const fGlowBig = el('filter', { id: 'f-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); el('feGaussianBlur', { stdDeviation: 3 }, fGlowBig);

    const CX = 160, APEX = 56;
    // ---- trunk, floor shadow & presents (drawn first) ----
    el('ellipse', { cx: CX, cy: 418, rx: 150, ry: 16, fill: '#000', opacity: .45, filter: 'url(#f-shadow)' });
    el('path', { d: `M${CX - 15} 340 L${CX + 15} 340 L${CX + 13} 418 L${CX - 13} 418Z`, fill: 'url(#t-trunk)' });
    el('path', { d: `M${CX - 9} 344 L${CX - 7} 416`, stroke: '#1d0d05', 'stroke-width': 1.2, opacity: .6 });
    // ---- foliage layers ----
    const N = 12, layers = [];
    let yTop = APEX + 4;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const hw = 22 + Math.pow(t, 0.9) * 126;
      const drop = 8 + hw * 0.4;
      layers.push({ yTop, hw, drop, yTip: yTop + drop, yBot: yTop + drop + 5 + hw * 0.05 });
      yTop += 13 + i * 1.9;
    }
    const layerPath = (L, seed) => {
      const { yTop, hw, yTip, yBot } = L; const lx = CX - hw, rx = CX + hw;
      let d = `M${CX} ${yTop} C${CX - hw * .25} ${yTop + (yTip - yTop) * .25} ${CX - hw * .7} ${yTip - 10} ${lx} ${yTip}`;
      // jagged lower edge from left tip to right tip through the lower centre
      const n = Math.max(16, Math.round(hw / 3.6));
      for (let k = 1; k < n; k++) {
        const u = k / n, x = lx + (rx - lx) * u;
        const base = yTip + (yBot - yTip) * Math.sin(u * Math.PI);
        const h = 3 + hw * 0.045;
        const spike = (k % 2 ? 1 : 0.2) * h * (0.45 + 0.75 * Math.abs(Math.sin(seed + k * 2.3)) + 0.3 * Math.sin(k * 0.9 + seed));
        d += ` L${(x + Math.sin(k * 1.3 + seed) * 1.2).toFixed(1)} ${(base + spike).toFixed(1)}`;
      }
      d += ` L${rx} ${yTip} C${CX + hw * .7} ${yTip - 10} ${CX + hw * .25} ${yTop + (yTip - yTop) * .25} ${CX} ${yTop}Z`;
      return d;
    };
    const foliage = el('g', { class: 'foliage', filter: 'url(#f-needle)' });
    for (let i = N - 1; i >= 0; i--) {
      const L = layers[i], d = layerPath(L, i * 3.1);
      el('path', { d, fill: '#04150d', opacity: .6, transform: 'translate(0 6)' }, foliage);
      el('path', { d, fill: 'url(#t-leaf)' }, foliage);
      el('path', { d, fill: 'url(#t-light)' }, foliage);
      // snow dusting near the tips
      const sw = 2 + L.hw * 0.02;
      const { yTop, hw, yTip } = L;
      el('path', { d: `M${CX - hw} ${yTip} C${CX - hw * .8} ${yTip - 6} ${CX - hw * .65} ${yTip - 9} ${CX - hw * .5} ${yTop + (yTip - yTop) * .5}`, stroke: 'url(#t-snowCap)', 'stroke-width': sw, fill: 'none', 'stroke-linecap': 'round', opacity: .9, filter: 'url(#f-soft)' }, foliage);
      el('path', { d: `M${CX + hw} ${yTip} C${CX + hw * .8} ${yTip - 6} ${CX + hw * .65} ${yTip - 9} ${CX + hw * .5} ${yTop + (yTip - yTop) * .5}`, stroke: 'url(#t-snowCap)', 'stroke-width': sw, fill: 'none', 'stroke-linecap': 'round', opacity: .9, filter: 'url(#f-soft)' }, foliage);
      if (i % 2 === 0) el('ellipse', { cx: CX + rand(-hw * .3, hw * .3), cy: yTop + (yTip - yTop) * .35, rx: 5 + hw * .05, ry: 2.5, fill: '#fff', opacity: .55, filter: 'url(#f-soft)' }, foliage);
    }
    // snow cap at apex
    el('path', { d: `M${CX - 8} ${APEX + 18} Q${CX} ${APEX - 2} ${CX + 8} ${APEX + 18} Q${CX} ${APEX + 12} ${CX - 8} ${APEX + 18}Z`, fill: '#fff', opacity: .85, filter: 'url(#f-soft)' });

    const present = (x, y, w, h, d, col, dark, rc) => {
      const gp = el('g', {});
      el('path', { d: `M${x} ${y} h${w} v${h} h-${w}z`, fill: col }, gp);                              // front
      el('path', { d: `M${x + w} ${y} l${d} -${d * .6} v${h} l-${d} ${d * .6}z`, fill: dark }, gp);    // side
      el('path', { d: `M${x} ${y} l${d} -${d * .6} h${w} l-${d} ${d * .6}z`, fill: col, opacity: .85 }, gp);  // top
      el('path', { d: `M${x} ${y} l${d} -${d * .6} h${w} l-${d} ${d * .6}z`, fill: '#fff', opacity: .14 }, gp);
      el('rect', { x: x + w / 2 - 4, y, width: 8, height: h, fill: rc }, gp);
      el('path', { d: `M${x + w / 2 + 4} ${y} l${d} -${d * .6} h-8 l-${d} ${d * .6}z`, fill: rc, opacity: .9 }, gp);
      el('rect', { x, y: y + h / 2 - 3, width: w, height: 6, fill: rc }, gp);
      el('path', { d: `M${x + w / 2} ${y - d * .3} c-9 -11 -16 -2 0 0 c9 -11 16 -2 0 0`, fill: 'none', stroke: rc, 'stroke-width': 3 }, gp);
      el('path', { d: `M${x} ${y + h - 6} h${w} v6 h-${w}z`, fill: '#000', opacity: .22 }, gp);
    };

    // presents sit in front of the lowest branches
    present(54, 384, 58, 42, 14, '#7d1f2e', '#4a0f19', '#e9c46a');
    present(116, 398, 42, 28, 10, '#f3e9d4', '#b7a27a', '#b3202f');
    present(196, 380, 62, 46, 16, '#17513c', '#0a2a1d', '#e9c46a');
    present(252, 402, 34, 24, 10, '#e9c46a', '#9c6b14', '#7d1f2e');

    // ---- tinsel garlands with lights ----
    const COLS = Object.keys(BULB), bulbs = [];
    const halos = el('g', { class: 'halos' }), glasses = el('g', { class: 'glasses' });
    const garlandLayers = [2, 4, 6, 8, 10];
    garlandLayers.forEach((li, gi) => {
      const L = layers[li], w = L.hw * 0.88, y0 = L.yTop + (L.yTip - L.yTop) * 0.6, tilt = gi % 2 ? 8 : -8, sag = 12 + w * 0.16;
      const d = `M${CX - w} ${y0 - tilt} Q${CX} ${y0 + sag} ${CX + w} ${y0 + tilt}`;
      el('path', { d, fill: 'none', stroke: 'url(#t-tinsel)', 'stroke-width': 3.2, opacity: .92 });
      el('path', { d, fill: 'none', stroke: '#fff6dd', 'stroke-width': 1, 'stroke-dasharray': '1 5', opacity: .75 });
      const p = el('path', { d, fill: 'none' }); const len = p.getTotalLength(), n = Math.max(5, Math.floor(len / 17)); p.remove();
      const probe = svgEl('path', { d }); svg.appendChild(probe);
      for (let j = 0; j <= n; j++) {
        const pt = probe.getPointAtLength((j / n) * len), col = COLS[(j + gi * 2) % COLS.length];
        const gb = el('g', { class: 'bulb' }, glasses); const x = pt.x, y = pt.y + 3;
        gb.style.setProperty('--c', BULB[col]); gb.style.setProperty('--d', rand(1.4, 3.2).toFixed(2) + 's'); gb.style.setProperty('--delay', rand(0, 2).toFixed(2) + 's');
        const halo = el('circle', { class: 'halo', cx: x, cy: y + 2, r: 13, fill: `url(#halo-${col})` }, halos);
        halo.style.setProperty('--d', gb.style.getPropertyValue('--d')); halo.style.setProperty('--delay', gb.style.getPropertyValue('--delay'));
        el('rect', { x: x - 1.6, y: y - 2.2, width: 3.2, height: 3, rx: .6, fill: '#3b4a3f' }, gb);
        el('path', { class: 'glass', d: `M${x} ${y} c-3.2 2.6 -3.2 6.2 0 8.4 c3.2 -2.2 3.2 -5.8 0 -8.4z` }, gb);
        el('ellipse', { cx: x - 1, cy: y + 3, rx: .7, ry: 1.3, fill: '#fff', opacity: .55 }, gb);
        bulbs.push({ gb, halo, y });
      }
      probe.remove();
    });
    // ---- glass baubles (decorative) ----
    const ornKeys = Object.keys(ORN);
    const bauble = (x, y, r, key, parent = svg) => {
      const gk = el('g', { class: 'bauble' }, parent);
      el('line', { x1: x, y1: y - r - 9, x2: x, y2: y - r - 3, stroke: '#e9c46a', 'stroke-width': .9, opacity: .7 }, gk);
      el('rect', { x: x - r * .3, y: y - r - 4, width: r * .6, height: 4, rx: .8, fill: '#c9962c' }, gk);
      el('circle', { cx: x, cy: y, r, fill: `url(#orn-${key})` }, gk);
      el('circle', { cx: x, cy: y, r, fill: 'none', stroke: '#fff', 'stroke-width': .6, opacity: .25 }, gk);
      el('ellipse', { cx: x - r * .33, cy: y - r * .4, rx: r * .3, ry: r * .18, transform: `rotate(-35 ${x - r * .33} ${y - r * .4})`, fill: '#fff', opacity: .7 }, gk);
      el('path', { d: `M${x - r * .7} ${y + r * .5} A${r} ${r} 0 0 0 ${x + r * .7} ${y + r * .5}`, fill: 'none', stroke: '#fff', 'stroke-width': .8, opacity: .22 }, gk);
      return gk;
    };
    const decoSpots = [];
    [[1, -.45], [1, .5], [3, -.55], [3, .3], [4, .6], [5, -.3], [5, .55], [6, -.6], [7, .15], [7, -.2], [8, .62], [8, -.5], [9, .35], [10, -.62], [10, .1], [11, .5], [11, -.3], [6, .4], [9, -.45]].forEach(([li, u], k) => {
      const L = layers[li]; const x = CX + u * L.hw * 0.78, y = L.yTop + (L.yTip - L.yTop) * (0.55 + Math.abs(u) * 0.3) + 4;
      bauble(x, y, 5 + (li % 3) * 1.2 + (k % 2) * 1.1, ornKeys[k % ornKeys.length]);
    });
    // ---- tappable ornaments ----
    const notes = card.notes || [];
    const ornSpots = [[layers[3], -0.18, 'burgundy'], [layers[6], 0.46, 'gold'], [layers[9], -0.5, 'ice']];
    const orns = ornSpots.map(([L, u, key], i) => {
      const x = CX + u * L.hw * 0.8, y = L.yTop + (L.yTip - L.yTop) * 0.75 + 6, r = 13;
      const g = el('g', { class: 'orn' });
      el('circle', { class: 'orn-glow', cx: x, cy: y, r: r * 2.3, fill: 'url(#t-ornGlow)' }, g);
      el('circle', { class: 'ring', cx: x, cy: y, r: r + 3 }, g);
      el('line', { x1: x, y1: y - r - 14, x2: x, y2: y - r - 4, stroke: '#e9c46a', 'stroke-width': 1.2 }, g);
      el('rect', { x: x - 4, y: y - r - 5, width: 8, height: 5, rx: 1, fill: '#c9962c' }, g);
      el('circle', { cx: x, cy: y + 2, r, fill: '#000', opacity: .35, filter: 'url(#f-soft)' }, g);
      el('circle', { cx: x, cy: y, r, fill: `url(#orn-${key})` }, g);
      el('circle', { cx: x, cy: y, r, fill: 'none', stroke: '#fff', 'stroke-width': .7, opacity: .3 }, g);
      el('ellipse', { cx: x - 4.5, cy: y - 5, rx: 4, ry: 2.4, transform: `rotate(-35 ${x - 4.5} ${y - 5})`, fill: '#fff', opacity: .75 }, g);
      el('path', { d: `M${x - 9} ${y + 6} A13 13 0 0 0 ${x + 9} ${y + 6}`, fill: 'none', stroke: '#fff', 'stroke-width': 1, opacity: .25 }, g);
      // small gold sparkle mark hinting it can be tapped
      el('path', { class: 'mark', d: `M${x} ${y - 5} c.5 3.5 1.5 4.5 5 5 c-3.5 .5 -4.5 1.5 -5 5 c-.5 -3.5 -1.5 -4.5 -5 -5 c3.5 -.5 4.5 -1.5 5 -5z`, fill: '#fff6dd' }, g);
      return g;
    });
    // ---- star ----
    const starPath = (cx, cy, R1, R2) => { let d = ''; for (let i = 0; i < 10; i++) { const r = i % 2 ? R2 : R1, a = -Math.PI / 2 + i * Math.PI / 5; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1); } return d + 'Z'; };
    const SY = APEX - 6;
    const starG = el('g', { class: 'star-g' });
    el('circle', { class: 'star-glow', cx: CX, cy: SY, r: 70, fill: 'url(#t-starGlow)' }, starG);
    const rays = el('g', { class: 'star-rays' }, starG);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 360, len = i % 2 ? 44 : 70; el('path', { d: `M${CX} ${SY} l-2.2 -${len} l2.2 -6 l2.2 6z`, fill: '#ffe9b8', opacity: i % 2 ? .35 : .6, transform: `rotate(${a} ${CX} ${SY})` }, rays); }
    el('ellipse', { class: 'star-flare', cx: CX, cy: SY, rx: 95, ry: 1.4, fill: '#fff6dd', filter: 'url(#f-glow)' }, starG);
    const body = el('g', { class: 'star-body' }, starG);
    el('path', { d: starPath(CX, SY, 26, 11), fill: 'url(#t-starG)', stroke: '#fff3cf', 'stroke-width': .8 }, body);
    el('path', { d: starPath(CX, SY, 26, 11), fill: 'none', stroke: '#8a5f17', 'stroke-width': .6, opacity: .5 }, body);
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; el('path', { d: `M${CX} ${SY} L${(CX + Math.cos(a) * 26).toFixed(1)} ${(SY + Math.sin(a) * 26).toFixed(1)} L${(CX + Math.cos(a + 0.628) * 11).toFixed(1)} ${(SY + Math.sin(a + 0.628) * 11).toFixed(1)}Z`, fill: '#fff', opacity: .22 }, body); }
    el('circle', { cx: CX, cy: SY, r: 4, fill: '#fff9e6' }, body);

    // ---- interactions ----
    let lit = false, opened = 0;
    const pop = $('#note-pop'), wrapEl = $('#tree-wrap'), hint = $('#tree-hint'), title = $('#tree-title');
    const setHint = (txt, icon) => { hint.textContent = ''; if (icon) { const s = document.createElement('span'); s.className = 'hint-ico'; s.appendChild(Icons.el(icon, { size: 16 })); hint.appendChild(s); } hint.appendChild(document.createTextNode(txt)); };
    const closePop = () => pop.classList.remove('show');
    const allDone = () => {
      setTitle(title, 'Something is waiting under the tree…');
      setHint('Psst… it has your name on it', 'gift');
      reveal('#s-tree .next');
    };
    starG.addEventListener('click', () => {
      if (lit) return; lit = true;
      starG.classList.add('lit'); wrapEl.classList.add('lit');
      Sound.play('chime');
      FX.burst(...center(body), 80, ['#ffe9b8', '#fff6dd', '#ffd98a', '#ffffff']);
      hint.textContent = '';
      bulbs.sort((a, b) => a.y - b.y);
      bulbs.forEach((b, i) => setTimeout(() => { b.gb.classList.add('on'); b.halo.classList.add('on'); if (i % 3 === 0) Sound.play('light', i / 3); if (i % 9 === 0) FX.sparkle(...center(b.gb), 4); }, 350 + i * 28));
      setTimeout(() => {
        snow.gust(3);
        if (!notes.length) return allDone();
        setTitle(title, 'Each ornament hides a little secret');
        setHint(`Tap the glowing ornaments · 0 / ${notes.length}`, 'hand');
        orns.slice(0, notes.length).forEach(o => o.classList.add('active'));
      }, 350 + bulbs.length * 28 + 500);
    });
    orns.forEach((o, i) => o.addEventListener('click', e => {
      e.stopPropagation();
      if (!o.classList.contains('active') && !o.classList.contains('opened')) return;
      pop.querySelector('p').textContent = notes[i];
      pop.classList.add('show');
      Sound.play('sparkle'); FX.sparkle(...center(o), 18);
      if (o.classList.contains('active')) {
        o.classList.remove('active'); o.classList.add('opened'); opened++;
        if (opened < notes.length) setHint(`Tap the glowing ornaments · ${opened} / ${notes.length}`, 'hand'); else hint.textContent = '';
        if (opened === notes.length) setTimeout(allDone, 600);
      }
    }));
    pop.querySelector('.note-x').addEventListener('click', e => { e.stopPropagation(); closePop(); });
    wrapEl.addEventListener('click', e => { if (!pop.contains(e.target)) closePop(); });
  };
  // ======================================================================
  // Gift
  // ======================================================================
  enter['s-gift'] = () => {
    enter['s-gift'] = null;
    const gift = $('#gift'), wrap = $('#gift-wrap'), hint = $('#gift-hint');
    let taps = 0;
    const nextBtn = $('#s-gift .next');
    const label = order.includes('s-memories') ? ["See what's inside", 'arrow'] : order.includes('s-letter') ? ['Read the letter inside', 'envelope'] : ['One last thing', 'sparkle'];
    nextBtn.textContent = ''; if (label[1] !== 'arrow') nextBtn.appendChild(Icons.el(label[1], { size: 18 }));
    const sp = document.createElement('span'); sp.textContent = label[0]; nextBtn.appendChild(sp); if (label[1] === 'arrow') nextBtn.appendChild(Icons.el('arrow', { size: 18 }));
    const tap = () => {
      if (taps >= 3) return;
      taps++;
      gift.classList.remove('w1', 'w2'); void gift.offsetWidth;
      const [gx, gy] = center(gift);
      if (taps === 1) { gift.classList.add('w1', 'g1'); Sound.play('jingle'); hint.textContent = 'Ooh, something rattles inside… tap again'; FX.sparkle(gx, gy - 60, 10); }
      else if (taps === 2) { gift.classList.add('w2', 'g2'); Sound.play('jingle'); Sound.play('paper'); hint.textContent = 'Almost there… one more'; FX.sparkle(gx, gy - 70, 18); }
      else open();
    };
    gift.addEventListener('click', tap);
    gift.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
    async function open() {
      gift.classList.add('open'); Sound.play('paper');
      hint.textContent = '';
      await sleep(260);
      wrap.classList.add('opened'); Sound.play('pop');
      const W = innerWidth, H = innerHeight, [bx, by] = center(gift);
      FX.popper(0, H, -58, 18, 170, 30);
      FX.popper(W, H, -122, 18, 170, 30);
      FX.burst(bx, by - 60, 120);
      snow.gust(6);
      const t = $('#gift-title'); t.classList.add('swap'); await sleep(400);
      t.textContent = ''; const a = document.createTextNode('Ta-da! '), b = document.createElement('span'); b.className = 'script gold-text'; b.style.fontSize = '1.3em'; b.textContent = 'Surprise!'; t.append(a, b); t.classList.remove('swap');
      await sleep(500); FX.popper(bx, by - 40, -90, 30, 140, 24); Sound.play('pop');
      await sleep(900); FX.rain(130);
      reveal('#s-gift .next');
    }
  };

  // ======================================================================
  // Memories
  // ======================================================================
  enter['s-memories'] = () => {
    enter['s-memories'] = null;
    const stack = $('#stack'), photos = card.photos;
    const caption = (txt, cls) => { const cap = document.createElement(cls === 'cap' ? 'div' : 'p'); cap.className = cls; if (txt) cap.textContent = txt; else cap.appendChild(Icons.el('heart', { size: 16 })); return cap; };
    const cards = photos.map((p, i) => {
      const c = document.createElement('div');
      c.className = 'polaroid';
      c.style.setProperty('--r', rand(-7, 7).toFixed(1) + 'deg');
      c.style.setProperty('--ox', rand(-8, 8).toFixed(0) + 'px');
      c.style.setProperty('--oy', rand(-6, 6).toFixed(0) + 'px');
      c.style.zIndex = photos.length - i;
      const ph = document.createElement('div'); ph.className = 'photo';
      const img = document.createElement('img'); img.src = p.src; img.alt = p.caption || 'memory'; img.draggable = false; ph.appendChild(img);
      const tape = document.createElement('i'); tape.className = 'tape a'; tape.style.transform = `rotate(${rand(-5, 5).toFixed(1)}deg)`;
      c.append(tape, ph, caption(p.caption, 'cap')); stack.appendChild(c);
      return c;
    });
    cards.slice().reverse().forEach((c, k) => setTimeout(() => { c.classList.add('in'); if (k % 2 === 0) Sound.play('swipe'); }, 250 + k * 160));

    let idx = 0;
    const count = () => ($('#mem-count').textContent = `${Math.min(idx + 1, cards.length)} / ${cards.length}`);
    count();
    const throwCard = (c, dir, dy = 0) => {
      c.classList.remove('drag'); c.classList.add('gone');
      c.style.transform = `translate(${dir * innerWidth}px, ${dy * 2 - 80}px) rotate(${dir * 45}deg)`;
      Sound.play('swipe');
      idx++;
      if (idx >= cards.length) return finish();
      count();
      FX.sparkle(...center(cards[idx]), 8);
    };
    let drag = null;
    stack.addEventListener('pointerdown', e => {
      const c = cards[idx]; if (!c || !c.contains(e.target)) return;
      drag = { c, x: e.clientX, y: e.clientY, t: Date.now(), dx: 0, dy: 0 };
      try { c.setPointerCapture(e.pointerId); } catch {}
      c.classList.add('drag');
    });
    stack.addEventListener('pointermove', e => {
      if (!drag) return;
      drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
      drag.c.style.transform = `translate(${drag.dx}px, ${drag.dy}px) rotate(${drag.dx * 0.06}deg)`;
    });
    const up = () => {
      if (!drag) return;
      const { c, dx, dy, t } = drag; drag = null;
      const dist = Math.hypot(dx, dy), v = Math.abs(dx) / Math.max(1, Date.now() - t);
      if (dist < 8) throwCard(c, Math.random() < 0.5 ? -1 : 1, -40);
      else if (Math.abs(dx) > 90 || v > 0.6) throwCard(c, Math.sign(dx) || 1, dy);
      else { c.classList.remove('drag'); c.style.transform = ''; }
    };
    stack.addEventListener('pointerup', up);
    stack.addEventListener('pointercancel', up);

    function finish() {
      setTimeout(() => {
        stack.style.display = 'none';
        const wall = $('#wall'); wall.classList.add('show');
        photos.forEach((p, i) => {
          const m = document.createElement('div'); m.className = 'mini';
          m.style.setProperty('--r', rand(-8, 8).toFixed(1) + 'deg');
          const tape = document.createElement('i'); tape.className = 'tape';
          const img = document.createElement('img'); img.src = p.src; img.alt = '';
          m.append(tape, img, caption(p.caption, 'cap-mini')); wall.appendChild(m);
          setTimeout(() => { m.classList.add('in'); Sound.play('light', i); }, 100 + i * 120);
        });
        setTitle($('#mem-title'), rel.done);
        $('#mem-hint').textContent = '';
        setTimeout(() => {
          reveal('#s-memories .next');
          $$('#wall .mini').forEach((m, i) => setTimeout(() => FX.sparkle(...center(m), 8), i * 90));
        }, 300 + photos.length * 120);
      }, 400);
    }
  };

  // ======================================================================
  // Letter
  // ======================================================================
  enter['s-letter'] = () => {
    enter['s-letter'] = null;
    const env = $('#envelope'), overlay = $('#paper-overlay'), paper = $('#paper'), out = $('#letter-text');
    let opened = false, typing = false, finishNow = false;
    env.addEventListener('click', async () => {
      if (opened) return; opened = true;
      env.classList.add('open');
      Sound.play('crack'); FX.sparkle(...center($('#seal')), 24);
      $('#letter-hint').textContent = '';
      await sleep(400); Sound.play('paper');
      await sleep(1400);
      overlay.classList.add('show'); Sound.play('paper');
      await sleep(950);
      type();
    });
    paper.addEventListener('click', e => { if (typing && !e.target.closest('button')) finishNow = true; });
    async function type() {
      typing = true;
      const text = card.letter.trim(), caret = document.createElement('span');
      caret.className = 'caret';
      const node = document.createTextNode('');
      out.append(node, caret);
      for (let i = 0; i < text.length; i++) {
        if (finishNow) { node.data = text; break; }
        const ch = text[i];
        node.data += ch;
        if (i % 3 === 0 && ch.trim()) Sound.play('tick');
        if (paper.scrollHeight - paper.scrollTop - paper.clientHeight < 140) paper.scrollTop = paper.scrollHeight;
        await sleep(ch === '\n' ? 260 : /[.!?]/.test(ch) ? 280 : /[,;]/.test(ch) ? 130 : 24 + Math.random() * 22);
      }
      typing = false; caret.remove();
      $('.sign').classList.add('show');
      Sound.play('sparkle');
      await sleep(700);
      reveal('#paper .next');
    }
  };

  // ======================================================================
  // Finale
  // ======================================================================
  let fwTimer;
  enter['s-finale'] = () => {
    $('#paper-overlay').classList.remove('show');
    Sound.play('chime');
    const nameEl = $('#to-name span'); if (!nameEl.classList.contains('chars')) chars(nameEl, 1300);
    setTimeout(() => FX.rain(200), 400);
    const heartFw = rel.hearts;
    FX.firework({ x: innerWidth / 2, y: innerHeight * 0.22, shape: heartFw ? 'heart' : 'peony', palette: heartFw ? ['#ff6b6b', '#ffb3a7', '#ffe0d0'] : undefined });
    setTimeout(() => FX.firework({ x: innerWidth * 0.25, y: innerHeight * 0.3, shape: 'willow' }), 700);
    setTimeout(() => FX.firework({ x: innerWidth * 0.75, y: innerHeight * 0.28, shape: 'crackle' }), 1300);
    const loop = () => {
      if (!$('#s-finale').classList.contains('active')) return;
      if (!document.hidden) FX.firework({ shape: heartFw && Math.random() < 0.25 ? 'heart' : pick(['peony', 'willow', 'crackle', 'ring', 'star']) });
      fwTimer = setTimeout(loop, rand(1100, 2200));
    };
    fwTimer = setTimeout(loop, 2200);
    const fl = $('#floaters');
    if (!fl.childElementCount && card.photos && card.photos.length) {
      for (let i = 0; i < Math.min(10, Math.max(6, card.photos.length)); i++) {
        const p = card.photos[i % card.photos.length], d = document.createElement('div'), z = Math.random();
        d.className = 'fl';
        d.style.cssText = `left:${i % 2 ? rand(80, 96) : rand(-6, 8)}%;--w:${(54 + z * 76).toFixed(0)}px;--r:${rand(-14, 14).toFixed(0)}deg;--dur:${(34 - z * 14).toFixed(1)}s;--delay:${(-rand(0, 30)).toFixed(1)}s;--o:${(0.22 + z * 0.3).toFixed(2)};--b:${(z > 0.75 ? 2.5 : z < 0.25 ? 1 : 0).toFixed(1)}px;z-index:${z > 0.75 ? 3 : 0}`;
        const img = document.createElement('img'); img.src = p.src; img.alt = '';
        d.appendChild(img); fl.appendChild(d);
      }
    }
  };
  $('#more-fw').addEventListener('click', () => {
    for (let i = 0; i < 7; i++) setTimeout(() => FX.firework({ shape: i % 3 === 0 && rel.hearts ? 'heart' : pick(['peony', 'willow', 'crackle', 'star']) }), i * 240);
  });
  $('#replay').addEventListener('click', () => location.reload());
})();
