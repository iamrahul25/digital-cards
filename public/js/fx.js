// Visual effects: depth-of-field snow + overlay particles (foil confetti, bloom sparks, glitter, fireworks)
// Public API (used by gift.js and create.js):
//   Snow(canvas, opts) -> { gust(v) }
//   FX.init(canvas); FX.popper(x,y,angle,spread,count,power); FX.burst(x,y,count,colors); FX.sparkle(x,y,count); FX.rain(count); FX.firework(opts)
(() => {
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];
  const TAU = Math.PI * 2;
  // warm "cozy" palette: champagne, gold, cream, burgundy, pine, a little ice
  const COLORS = ['#f3dfae', '#e9c46a', '#fff6dd', '#ffd27a', '#c9962c', '#b3202f', '#e2574c', '#1f6b4e', '#9fd4e8', '#ffffff'];

  function fit(canvas, dpr = DPR) {
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  // Pre-rendered soft sprites (cheap bloom without shadowBlur)
  const spriteCache = new Map();
  function glow(color, size = 64, core = 0.08, mid = 0.3) {
    const key = color + size + core + mid;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), r = size / 2;
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(core, color);
    grd.addColorStop(mid, hexA(color, 0.35));
    grd.addColorStop(1, hexA(color, 0));
    g.fillStyle = grd; g.fillRect(0, 0, size, size);
    spriteCache.set(key, c);
    return c;
  }
  function hexA(hex, a) {
    if (hex[0] !== '#') return hex;
    const n = parseInt(hex.length === 4 ? hex.slice(1).split('').map(ch => ch + ch).join('') : hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function softFlake(size) {
    const key = 'flake' + size;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), r = size / 2;
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    grd.addColorStop(0, 'rgba(255,250,240,1)');
    grd.addColorStop(0.35, 'rgba(255,250,240,.75)');
    grd.addColorStop(0.7, 'rgba(255,250,240,.18)');
    grd.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = grd; g.fillRect(0, 0, size, size);
    spriteCache.set(key, c);
    return c;
  }

  // ---------------- Snow (3 depth bands: far/sharp · mid · near/bokeh) ----------------
  window.Snow = function (canvas, opts = {}) {
    const ctx = canvas.getContext('2d');
    let { w, h } = fit(canvas);
    const density = opts.density || 1;
    let flakes = [], wind = 0, windTarget = 0, boost = 0, t = 0;
    const make = (top) => {
      const u = Math.random();
      // depth: 0 far … 1 near. Skewed so most flakes are mid/far
      const z = u < 0.55 ? rand(0, 0.35) : u < 0.9 ? rand(0.35, 0.78) : rand(0.78, 1);
      const r = z < 0.35 ? rand(0.6, 1.3) : z < 0.78 ? rand(1.3, 2.6) : rand(3.2, 7);
      return { x: rand(0, w), y: top ? rand(-h * 0.2, -10) : rand(0, h), z, r, vy: 0.25 + z * z * 1.6 + r * 0.04, ph: rand(0, TAU), sw: rand(0.3, 1.2), a: z < 0.35 ? rand(0.3, 0.6) : z < 0.78 ? rand(0.55, 0.9) : rand(0.18, 0.4) };
    };
    const reset = () => { flakes = Array.from({ length: Math.min(260, Math.round((w * h) / 7000 * density) + 40) }, () => make(false)); };
    reset();
    window.addEventListener('resize', () => { ({ w, h } = fit(canvas)); reset(); });
    window.addEventListener('pointermove', e => { windTarget = (e.clientX / w - 0.5) * 1.4; }, { passive: true });
    let last = performance.now();
    (function loop(now) {
      const dt = Math.min((now - last) / 16.67, 3); last = now; t += 0.004 * dt;
      const drift = Math.sin(t) * 0.35 + Math.sin(t * 2.3) * 0.15;
      wind += (windTarget + drift - wind) * 0.02; boost *= Math.pow(0.97, dt);
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.ph += 0.012 * dt;
        f.y += (f.vy + boost * (0.3 + f.z)) * dt;
        f.x += (Math.sin(f.ph) * f.sw * (0.3 + f.z * 0.6) + wind * (0.3 + f.z * 1.4) + boost * 0.3 * f.z) * dt;
        if (f.y > h + 12) { Object.assign(f, make(true)); }
        if (f.x > w + 12) f.x = -12; else if (f.x < -12) f.x = w + 12;
        ctx.globalAlpha = f.a;
        if (f.z < 0.35) { ctx.fillStyle = '#fff8ec'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill(); }
        else { const s = f.r * (f.z > 0.78 ? 3.2 : 2.4); ctx.drawImage(softFlake(f.z > 0.78 ? 64 : 32), f.x - s / 2, f.y - s / 2, s, s); }
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(loop);
    })(last);
    return { gust(v = 6) { boost = Math.max(boost, v); } };
  };

  // ---------------- Overlay FX ----------------
  const FX = {};
  let canvas, ctx, W, H, parts = [], rockets = [], running = false;

  FX.init = (c) => {
    canvas = c; ctx = c.getContext('2d');
    ({ w: W, h: H } = fit(canvas));
    window.addEventListener('resize', () => ({ w: W, h: H } = fit(canvas)));
  };
  function start() { if (!running) { running = true; requestAnimationFrame(tick); } }

  // --- confetti: foil pieces with 3D flutter & specular flash
  function confetti(x, y, vx, vy) {
    const u = Math.random();
    const shape = u < 0.12 ? 'circle' : u < 0.3 ? 'ribbon' : u < 0.38 ? 'star' : 'rect';
    const c = pick(COLORS), foil = Math.random() < 0.55;
    parts.push({ k: 'c', x, y, vx, vy, c, foil, w: rand(5, 10), h: rand(7, 15), shape,
      rot: rand(0, TAU), vr: rand(-0.22, 0.22), tilt: rand(0, TAU), vt: rand(0.07, 0.2), roll: rand(0, TAU), vroll: rand(-0.1, 0.1),
      life: 1, decay: rand(0.004, 0.0075), wob: rand(0.5, 1.4) });
  }

  FX.popper = (x, y, angleDeg = -90, spread = 40, count = 120, power = 22) => {
    for (let i = 0; i < count; i++) {
      const a = (angleDeg + rand(-spread, spread)) * Math.PI / 180, p = rand(power * 0.4, power);
      confetti(x, y, Math.cos(a) * p, Math.sin(a) * p);
    }
    for (let i = 0; i < 34; i++) {
      const a = (angleDeg + rand(-spread, spread)) * Math.PI / 180, p = rand(4, power * 0.85);
      parts.push({ k: 's', x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p, c: '#ffe9b8', r: rand(1, 2.4), life: 1, decay: rand(0.018, 0.035), g: 0.16, trail: [] });
    }
    for (let i = 0; i < 18; i++) {
      const a = (angleDeg + rand(-spread, spread)) * Math.PI / 180, p = rand(3, power * 0.7);
      parts.push({ k: 'g', x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p, c: pick(['#fff6dd', '#ffe9a8', '#ffffff']), r: rand(0.8, 1.8), life: 1, decay: rand(0.008, 0.014), g: 0.08, ph: rand(0, TAU) });
    }
    start();
  };

  FX.burst = (x, y, count = 80, colors) => {
    const pal = colors || ['#ffe9b8', '#e9c46a', '#fff6dd', '#ffd27a', '#ffffff'];
    parts.push({ k: 'flash', x, y, r: 10 + count * 0.9, c: pal[0], life: 1, decay: 0.08 });
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU), p = rand(1.5, 8.5);
      parts.push({ k: 's', x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p, c: pick(pal), r: rand(1.1, 2.8), life: 1, decay: rand(0.011, 0.024), g: 0.05, drag: 0.965, trail: [] });
    }
    for (let i = 0; i < count * 0.3; i++) {
      const a = rand(0, TAU), p = rand(0.5, 4);
      parts.push({ k: 'g', x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p - 0.5, c: '#fff6dd', r: rand(0.7, 1.6), life: 1, decay: rand(0.006, 0.012), g: 0.03, ph: rand(0, TAU) });
    }
    start();
  };

  FX.sparkle = (x, y, count = 14) => {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU), p = rand(0.4, 3.2);
      parts.push({ k: 'star', x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p - 0.9, c: Math.random() < 0.6 ? '#ffe9a8' : '#fff', r: rand(1.6, 4.2), life: 1, decay: rand(0.014, 0.03), g: 0.03, rot: rand(0, 6), vr: rand(-0.08, 0.08) });
    }
    for (let i = 0; i < count * 0.6; i++) {
      const a = rand(0, TAU), p = rand(0.2, 2);
      parts.push({ k: 'g', x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p - 0.6, c: '#fff6dd', r: rand(0.6, 1.4), life: 1, decay: rand(0.012, 0.02), g: 0.02, ph: rand(0, TAU) });
    }
    start();
  };

  FX.rain = (count = 160) => {
    for (let i = 0; i < count; i++) confetti(rand(0, W), rand(-H * 0.6, -10), rand(-1, 1), rand(1, 4));
    start();
  };

  // --- fireworks. shape: 'peony' | 'ring' | 'heart' | 'willow' | 'crackle' | 'star'
  const PALETTES = [['#ffd98a', '#fff3cf', '#e9c46a'], ['#ff6b6b', '#ffb3a7', '#ffe0d0'], ['#ffb24a', '#ffd79a', '#fff0d0'], ['#a8e6cf', '#e0fff5', '#ffffff'], ['#9fd4ff', '#ffffff', '#e9f6ff'], ['#f3dfae', '#ffffff', '#ffd27a'], ['#ff8fab', '#ffd1dc', '#fff']];
  FX.firework = (opts = {}) => {
    const x = opts.x ?? rand(W * 0.15, W * 0.85);
    const ty = opts.y ?? rand(H * 0.12, H * 0.42);
    const shape = opts.shape || pick(['peony', 'peony', 'ring', 'willow', 'crackle', 'star']);
    const pal = opts.palette || (shape === 'willow' ? ['#ffd98a', '#f3dfae', '#ffb24a'] : pick(PALETTES));
    rockets.push({ x, y: H + 10, ty, vy: -rand(9.5, 13.5), vx: rand(-0.4, 0.4), shape, pal, trail: [], t: 0 });
    window.Sound && Sound.play('whistle');
    start();
  };

  function explode(r) {
    const n = r.shape === 'heart' ? 96 : r.shape === 'willow' ? 80 : r.shape === 'star' ? 100 : 120;
    parts.push({ k: 'flash', x: r.x, y: r.y, r: 90, c: r.pal[0], life: 1, decay: 0.07 });
    const base = rand(0, TAU);
    for (let i = 0; i < n; i++) {
      let vx, vy, p;
      const t = (i / n) * TAU;
      if (r.shape === 'heart') {
        const s = 0.4 * rand(0.94, 1.04);
        vx = 16 * Math.pow(Math.sin(t), 3) * s; vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s;
      } else if (r.shape === 'ring') {
        p = 6.5 * rand(0.97, 1.03); vx = Math.cos(t + base) * p; vy = Math.sin(t + base) * p * 0.85;
      } else if (r.shape === 'star') {
        const k = 5, rad = 0.55 + 0.45 * Math.abs(Math.cos(k * t / 2)); p = 7.5 * rad;
        vx = Math.cos(t + base) * p; vy = Math.sin(t + base) * p;
      } else {
        const a = t + rand(-0.06, 0.06); p = r.shape === 'willow' ? rand(2.5, 6) : rand(2.8, 7.8);
        vx = Math.cos(a) * p; vy = Math.sin(a) * p;
      }
      const willow = r.shape === 'willow';
      parts.push({ k: 's', x: r.x, y: r.y, vx, vy, c: r.pal[i % r.pal.length], r: willow ? rand(1.2, 2) : rand(1.3, 2.6),
        life: 1, decay: willow ? rand(0.0045, 0.007) : rand(0.009, 0.015), g: willow ? 0.075 : 0.045, drag: willow ? 0.982 : 0.972,
        trail: [], tl: willow ? 16 : 6, crackle: r.shape === 'crackle', glit: willow || Math.random() < 0.3 });
    }
    window.Sound && Sound.play('boom');
  }

  function drawStar(x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(r * 0.12, r * 0.12, r, 0); ctx.quadraticCurveTo(r * 0.12, -r * 0.12, 0, 0);
    }
    ctx.fill(); ctx.restore();
  }
  function drawRibbon(w, h) {
    ctx.beginPath(); ctx.moveTo(-w * 0.25, -h);
    for (let s = -h; s <= h; s += 3) ctx.lineTo(Math.sin(s * 0.6) * w * 0.35 - w * 0.25, s);
    for (let s = h; s >= -h; s -= 3) ctx.lineTo(Math.sin(s * 0.6) * w * 0.35 + w * 0.25, s);
    ctx.closePath(); ctx.fill();
  }

  let last = 0;
  function tick(now) {
    const dt = last ? Math.min((now - last) / 16.67, 3) : 1; last = now;
    ctx.clearRect(0, 0, W, H);

    // rockets
    ctx.globalCompositeOperation = 'lighter';
    rockets = rockets.filter(r => {
      r.t += dt;
      r.trail.push([r.x, r.y]); if (r.trail.length > 12) r.trail.shift();
      r.y += r.vy * dt; r.vy *= Math.pow(0.986, dt);
      r.x += (r.vx + Math.sin(r.y * 0.04) * 0.35) * dt;
      ctx.strokeStyle = 'rgba(255,220,160,0.5)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();
      r.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.drawImage(glow('#ffd98a', 32), r.x - 8, r.y - 8, 16, 16);
      if (Math.random() < 0.6) parts.push({ k: 'g', x: r.x + rand(-2, 2), y: r.y + rand(0, 4), vx: rand(-0.4, 0.4), vy: rand(0.2, 1), c: '#ffe9a8', r: rand(0.6, 1.3), life: 1, decay: rand(0.03, 0.06), g: 0.04, ph: rand(0, TAU) });
      if (r.y <= r.ty || r.vy > -2.2) { explode(r); return false; }
      return true;
    });

    const next = [];
    for (const p of parts) {
      p.life -= p.decay * dt;
      if (p.life <= 0 || p.y > H + 40) continue;
      if (p.k === 'c') {
        p.vx *= Math.pow(0.97, dt); p.vy = p.vy * Math.pow(0.97, dt) + 0.3 * dt;
        if (p.vy > 3.6) p.vy = 3.6;
        p.tilt += p.vt * dt; p.rot += p.vr * dt; p.roll += p.vroll * dt;
        p.x += (p.vx + Math.sin(p.tilt) * p.wob) * dt; p.y += p.vy * dt;
        const cosT = Math.cos(p.tilt), face = Math.abs(cosT);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = Math.min(1, p.life * 2.5);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.max(0.08, face)); ctx.transform(1, Math.sin(p.roll) * 0.25, 0, 1, 0, 0);
        // base colour, darker on the back side
        ctx.fillStyle = cosT < 0 ? shade(p.c, 0.55) : p.c;
        if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, TAU); ctx.fill(); }
        else if (p.shape === 'ribbon') drawRibbon(p.w, p.h);
        else if (p.shape === 'star') drawStar(0, 0, p.w * 0.9, 0);
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * 0.62);
        // foil specular: brief hot flash when the face catches the light
        if (p.foil) {
          const spec = Math.pow(Math.max(0, Math.sin(p.tilt * 2 + p.roll)), 8);
          if (spec > 0.05) {
            ctx.globalAlpha = Math.min(1, p.life * 2.5) * spec * 0.95; ctx.fillStyle = '#fff';
            if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, TAU); ctx.fill(); }
            else if (p.shape === 'ribbon') drawRibbon(p.w, p.h);
            else if (p.shape === 'star') drawStar(0, 0, p.w * 0.9, 0);
            else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * 0.62);
          }
        }
        ctx.restore();
      } else if (p.k === 'flash') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = p.life * 0.9;
        const s = p.r * (2.2 - p.life) * 2;
        ctx.drawImage(glow(p.c, 128, 0.04, 0.22), p.x - s / 2, p.y - s / 2, s, s);
      } else if (p.k === 'g') {
        // glitter: tiny additive points that flicker
        p.vx *= Math.pow(0.97, dt); p.vy = p.vy * Math.pow(0.97, dt) + p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.ph += 0.45 * dt;
        const tw = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(p.ph)), 3);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, p.life) * tw;
        const s = p.r * 7;
        ctx.drawImage(glow(p.c, 32, 0.1, 0.35), p.x - s / 2, p.y - s / 2, s, s);
      } else {
        const drag = Math.pow(p.drag || 0.96, dt);
        p.vx *= drag; p.vy = p.vy * drag + p.g * dt;
        if (p.trail) { p.trail.push([p.x, p.y]); if (p.trail.length > (p.tl || 5)) p.trail.shift(); }
        p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalCompositeOperation = 'lighter';
        const a = Math.max(0, p.life);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.c;
        if (p.k === 'star') { p.rot += (p.vr || 0.05); drawStar(p.x, p.y, p.r * 2.2, p.rot); ctx.globalAlpha = a * 0.5; ctx.drawImage(glow(p.c, 32, 0.1, 0.35), p.x - p.r * 3, p.y - p.r * 3, p.r * 6, p.r * 6); }
        else {
          if (p.trail && p.trail.length > 1) {
            const grd = ctx.createLinearGradient(p.trail[0][0], p.trail[0][1], p.x, p.y);
            grd.addColorStop(0, hexA(p.c, 0)); grd.addColorStop(1, hexA(p.c, 0.9));
            ctx.strokeStyle = grd; ctx.lineWidth = p.r * 1.1; ctx.lineCap = 'round'; ctx.beginPath();
            p.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineTo(p.x, p.y); ctx.stroke();
          }
          // bloom core
          const s = p.r * 6;
          ctx.globalAlpha = a * 0.55; ctx.drawImage(glow(p.c, 32, 0.12, 0.4), p.x - s / 2, p.y - s / 2, s, s);
          ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.life > 0.3 ? 0.7 : 0.45), 0, TAU); ctx.fill();
          if (p.glit && Math.random() < 0.06 && p.life < 0.75) parts.push({ k: 'g', x: p.x, y: p.y, vx: p.vx * 0.2, vy: p.vy * 0.2, c: '#fff6dd', r: rand(0.6, 1.2), life: 1, decay: rand(0.02, 0.04), g: 0.03, ph: rand(0, TAU) });
          if (p.crackle && p.life < 0.5 && Math.random() < 0.08) {
            for (let i = 0; i < 3; i++) { const an = rand(0, TAU), pw = rand(0.5, 2.2); next.push({ k: 'g', x: p.x, y: p.y, vx: Math.cos(an) * pw, vy: Math.sin(an) * pw, c: '#fff', r: rand(0.7, 1.4), life: 1, decay: rand(0.03, 0.06), g: 0.05, ph: rand(0, TAU) }); }
            if (Math.random() < 0.06 && window.Sound) Sound.play('crack');
          }
        }
      }
      next.push(p);
    }
    parts = next;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (parts.length || rockets.length) requestAnimationFrame(tick);
    else { running = false; last = 0; ctx.clearRect(0, 0, W, H); }
  }
  function shade(hex, k) {
    if (hex[0] !== '#') return hex;
    const n = parseInt(hex.length === 4 ? hex.slice(1).split('').map(ch => ch + ch).join('') : hex.slice(1), 16);
    return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
  }

  window.FX = FX;
})();
