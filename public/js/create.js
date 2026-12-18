(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  const isMobile = () => window.innerWidth < 700;
  const fine = matchMedia('(pointer: fine)').matches;

  // ============================================================
  // Atmosphere: bokeh lights with parallax + near, out-of-focus snow
  // ============================================================
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }; // -1..1
  window.addEventListener('pointermove', e => {
    pointer.tx = (e.clientX / innerWidth - 0.5) * 2;
    pointer.ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });
  if (!fine && window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      pointer.tx = clamp(e.gamma / 30, -1, 1); pointer.ty = clamp((e.beta - 45) / 30, -1, 1);
    }, { passive: true });
  }

  function fitCanvas(c) {
    const w = innerWidth, h = innerHeight;
    c.width = Math.round(w * DPR); c.height = Math.round(h * DPR);
    c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0);
    return { w, h };
  }

  (function bokeh() {
    const c = $('#bokeh'), ctx = c.getContext('2d');
    let { w, h } = fitCanvas(c);
    const PAL = [[255, 190, 90], [255, 150, 70], [233, 185, 75], [255, 110, 120], [120, 200, 150], [255, 230, 170]];
    let lights = [];
    const make = () => {
      const z = Math.random(); // 0 far .. 1 near
      const col = PAL[(Math.random() * PAL.length) | 0];
      return { x: rand(-0.1, 1.1), y: rand(-0.1, 1.1), z, r: 10 + z * z * 90 + rand(0, 20), col, a: 0.08 + (1 - z) * 0.22, ph: rand(0, 6.28), sp: rand(0.00004, 0.00012), drift: rand(-0.00002, 0.00002) };
    };
    const reset = () => { const n = isMobile() ? 22 : 38; lights = Array.from({ length: n }, make); };
    reset();
    addEventListener('resize', () => { ({ w, h } = fitCanvas(c)); reset(); });
    let last = performance.now();
    (function loop(now) {
      const dt = Math.min(now - last, 50); last = now;
      pointer.x += (pointer.tx - pointer.x) * 0.04; pointer.y += (pointer.ty - pointer.y) * 0.04;
      const scroll = scrollY;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        l.ph += l.sp * dt; l.x += l.drift * dt;
        if (l.x > 1.15) l.x = -0.15; else if (l.x < -0.15) l.x = 1.15;
        const px = l.x * w + Math.sin(l.ph) * 30 * (0.3 + l.z) - pointer.x * 40 * l.z;
        const py = l.y * h + Math.cos(l.ph * 0.8) * 24 * (0.3 + l.z) - pointer.y * 30 * l.z - scroll * 0.12 * l.z;
        const yy = ((py % (h + 300)) + (h + 300)) % (h + 300) - 150;
        const pulse = 0.85 + Math.sin(l.ph * 3) * 0.15;
        const g = ctx.createRadialGradient(px, yy, 0, px, yy, l.r);
        const [r, gg, b] = l.col;
        g.addColorStop(0, `rgba(${r},${gg},${b},${l.a * pulse})`);
        g.addColorStop(0.6, `rgba(${r},${gg},${b},${l.a * pulse * 0.55})`);
        g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, yy, l.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      requestAnimationFrame(loop);
    })(last);
  })();

  (function nearSnow() {
    const c = $('#nearsnow'), ctx = c.getContext('2d');
    let { w, h } = fitCanvas(c);
    let flakes = [];
    const make = (top) => ({ x: rand(0, w), y: top ? rand(-200, -10) : rand(0, h), r: rand(5, 14), vy: rand(0.5, 1.1), vx: rand(-0.2, 0.2), a: rand(0.08, 0.22), ph: rand(0, 6.28) });
    const reset = () => { flakes = Array.from({ length: isMobile() ? 10 : 18 }, () => make(false)); };
    reset();
    addEventListener('resize', () => { ({ w, h } = fitCanvas(c)); reset(); });
    let last = performance.now();
    (function loop(now) {
      const dt = Math.min((now - last) / 16.67, 3); last = now;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.ph += 0.012 * dt; f.y += f.vy * dt; f.x += (f.vx + Math.sin(f.ph) * 0.4 + pointer.x * 0.6) * dt;
        if (f.y > h + 30) Object.assign(f, make(true), { x: rand(0, w) });
        if (f.x > w + 30) f.x = -30; else if (f.x < -30) f.x = w + 30;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, `rgba(255,250,240,${f.a})`); g.addColorStop(0.5, `rgba(255,250,240,${f.a * 0.6})`); g.addColorStop(1, 'rgba(255,250,240,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(loop);
    })(last);
  })();

  const snow = Snow($('#snow'), { density: 0.6 });
  FX.init($('#fx'));

  // Hero parallax on the gift + baubles
  const stage = $('#gift-stage');
  (function heroParallax() {
    let px = 0, py = 0;
    (function loop() {
      px += (pointer.x * 10 - px) * 0.05; py += (pointer.y * 8 - py) * 0.05;
      stage.style.setProperty('--px', px.toFixed(2) + 'px'); stage.style.setProperty('--py', py.toFixed(2) + 'px');
      requestAnimationFrame(loop);
    })();
  })();
  stage.addEventListener('click', e => { Sound.init(); Sound.play('sparkle'); FX.sparkle(e.clientX, e.clientY, 20); snow.gust(5); });

  // Sound unlock on first interaction
  const unlock = () => { Sound.init(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  const play = (n) => { try { Sound.play(n); } catch { /* ignore */ } };

  // Magnetic buttons (fine pointers only)
  if (fine) {
    $$('.cz-btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px');
        b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }
  const sparkleAt = (el, n = 14) => { const r = el.getBoundingClientRect(); FX.sparkle(r.left + r.width / 2, r.top + r.height / 2, n); };

  // Journey cards: gentle staggered float on desktop
  $$('.jcard').forEach((c, i) => { c.style.animation = `rise 1s ${0.9 + i * 0.1}s cubic-bezier(.16,1,.3,1) both`; });

  const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2400); };

  // ============================================================
  // Presets
  // ============================================================
  const P = {
    love: [
      { headline: 'To the one who makes every day feel like Christmas morning.',
        notes: ['Your smile is my favourite light — brighter than every one on this tree.', 'Every moment with you is a gift I never want to stop unwrapping.', "If I could choose again, I'd choose you. Every Christmas. Always."],
        letter: "This year flew by, but every best part of it had you in it.\n\nThank you for the laughs, the late-night talks, and for making ordinary days feel magical. You are my favourite person, my safe place, and my greatest adventure.\n\nHere's to more cosy nights, more silly memories, and a lifetime of Christmases together.",
        finale: 'You are my favourite gift — this Christmas and always.' },
      { headline: "All I want for Christmas is… well, you already know. It's you.",
        notes: ['I fall for you a little more every single day.', 'You are home to me — wherever we are.', 'My favourite place in the whole world is right next to you.'],
        letter: "I made this little surprise because some feelings are too big for a text message.\n\nYou make me braver, softer and happier than I ever knew I could be. Thank you for loving me on my good days and my messy ones.\n\nWhatever next year brings, I want to face it holding your hand.",
        finale: 'I love you more than all the lights on every tree in the world.' },
    ],
    friend: [
      { headline: 'To my partner-in-crime — the world is brighter with you in it.',
        notes: ['You make the worst days funny and the best days legendary.', "Thank you for always showing up — even when I didn't ask.", 'Friends like you are the real Christmas miracle.'],
        letter: "Another year of inside jokes, random voice notes and memories I'd never trade.\n\nThanks for being the person I can call about anything — the one who hypes me up and keeps me grounded at the same time.\n\nNo matter where life takes us, you've got a friend in me. Always.",
        finale: 'Merry Christmas to my favourite human. Here’s to many more years of us!' },
      { headline: "Some people are family by blood. You're family by choice.",
        notes: ['Every chaotic plan is better with you in it.', 'You’re the reason my camera roll is 90% nonsense.', 'Thank you for being you. Never change.'],
        letter: "I don't say it enough, so here it is, wrapped in a bow: you're one of the best things that ever happened to me.\n\nThanks for the laughs, the honesty, and for sticking around through everything.\n\nMerry Christmas — let's make next year even more ridiculous.",
        finale: 'Cheers to us — partners in crime, forever.' },
    ],
    family: [
      { headline: "Home isn't a place — it's you.",
        notes: ['Thank you for every sacrifice you made that I never saw.', 'You taught me what love really looks like.', 'My best Christmas memories all have you in them.'],
        letter: "Every Christmas reminds me how lucky I am to have you.\n\nThank you for the warm meals, the endless patience, the hugs when I needed them, and a love that never once ran out.\n\nI don't say it enough, but I love you more than words can wrap.",
        finale: "Wishing you all the warmth, joy and love you've always given us." },
      { headline: 'The best gift I ever got was having you as family.',
        notes: ['You make every house feel like home.', 'I carry your lessons with me every day.', 'Thank you for believing in me first.'],
        letter: "Christmas always brings me back to you — the stories, the laughter, the food, and all those little traditions that made me who I am.\n\nThank you for everything you've given me, seen and unseen.\n\nThis one's for you, with all my heart.",
        finale: 'Merry Christmas to the heart of our family.' },
    ],
    special: [
      { headline: 'Just a little reminder that someone thinks you’re wonderful.',
        notes: ['Talking to you is the best part of my day.', 'You have no idea how bright you make things.', 'I hope this Christmas is as lovely as you are.'],
        letter: "I wasn't sure how to say this, so I made you a little Christmas surprise instead.\n\nYou bring a kind of warmth that's rare — the kind that makes people around you feel seen. I'm really glad you're in my life.\n\nMerry Christmas. I hope it's full of everything that makes you smile.",
        finale: 'Wishing you a Christmas as wonderful as you are.' },
      { headline: 'Of all the lights this season, you shine the brightest.',
        notes: ['Your laugh is contagious — in the best way.', 'You make ordinary moments feel special.', 'The world is lucky to have you. So am I.'],
        letter: "This is my slightly over-the-top way of saying: you matter, and you make a difference.\n\nThank you for the kindness, the conversations and the smiles.\n\nI hope this little surprise makes your Christmas a tiny bit brighter.",
        finale: 'Merry Christmas — keep shining.' },
    ],
    self: [
      { headline: 'To me — for surviving, growing and glowing this year.',
        notes: ['You did hard things this year. Be proud.', 'Rest is not a reward. It’s a right.', 'The best is still ahead of you.'],
        letter: "This year asked a lot of you — and you showed up anyway. You learned, you healed, you laughed again.\n\nThis Christmas, be gentle with yourself. Celebrate how far you've come.\n\nYou deserve every good thing that's coming your way.",
        finale: "Merry Christmas to me. I'm proud of who I'm becoming." },
      { headline: 'Dear me: you are enough, exactly as you are.',
        notes: ['Your own company is a gift.', 'Look how far you’ve come.', 'Next year: more joy, less worry.'],
        letter: "Single, solo, independent, whole.\n\nThis Christmas is a reminder to love yourself the way you love the people around you — loudly and without conditions.\n\nTreat yourself. Dance in the kitchen. Make the hot chocolate extra sweet.",
        finale: 'The love I give myself is the best gift of all.' },
    ],
  };
  const REL_NAMES = { love: 'My love', friend: 'Best friend', family: 'Family', special: 'Someone special', self: 'Just me' };

  let relation = 'love', variant = 0, applied = null;
  const fields = () => ({ headline: $('#headline'), letter: $('#letter'), finale: $('#finale'), notes: $$('.note') });

  function applyPreset(force) {
    const preset = P[relation][variant % P[relation].length], f = fields();
    const replace = (el, oldVal, newVal) => { if (force || !el.value.trim() || (applied && el.value === oldVal)) el.value = newVal; };
    replace(f.headline, applied?.headline, preset.headline);
    replace(f.letter, applied?.letter, preset.letter);
    replace(f.finale, applied?.finale, preset.finale);
    f.notes.forEach((n, i) => replace(n, applied?.notes[i], preset.notes[i]));
    applied = preset;
    updateCount(); growNotes(); growLetter(); updatePreview();
  }

  $$('.rel').forEach(b => b.addEventListener('click', () => {
    $$('.rel').forEach(x => x.classList.toggle('active', x === b));
    relation = b.dataset.rel; variant = 0;
    const self = relation === 'self';
    $('#to-label').textContent = self ? 'Your name' : 'Their name';
    $('#from-field').style.display = self ? 'none' : '';
    $('#p-emb').querySelector('use').setAttribute('href', '#r-' + relation);
    applyPreset(false);
    sparkleAt(b, 16); play('pop');
  }));
  $('#suggest').addEventListener('click', e => {
    variant++; applyPreset(true);
    sparkleAt(e.currentTarget, 18); play('sparkle');
    toast('Fresh words added. Edit them however you like');
  });
  const updateCount = () => ($('#letter-count').textContent = `${$('#letter').value.length} / 5000`);
  $('#letter').addEventListener('input', updateCount);
  $('#letter').addEventListener('focus', () => play('paper'), { once: true });

  // auto-grow the letter so the stationery never shows a scrollbar or resize handle
  const letterEl = $('#letter');
  function growLetter() { letterEl.style.height = 'auto'; letterEl.style.height = Math.max(240, letterEl.scrollHeight + 8) + 'px'; }
  letterEl.addEventListener('input', growLetter);
  addEventListener('resize', growLetter);
  // auto-grow ornament notes
  function growNotes() { $$('.note, .fl textarea').forEach(n => { n.style.height = 'auto'; n.style.height = n.scrollHeight + 'px'; }); }
  $$('.note, .fl textarea').forEach(n => n.addEventListener('input', growNotes));
  addEventListener('resize', growNotes);

  // ============================================================
  // Live preview + summary
  // ============================================================
  const ptag = $('#ptag');
  let bumpT;
  function updatePreview() {
    const to = $('#to').value.trim(), from = $('#from').value.trim();
    const self = relation === 'self';
    $('#p-to').textContent = to || (self ? 'Me' : 'You');
    $('#p-headline').textContent = $('#headline').value.trim() || 'Your opening line will appear here.';
    $('#p-from').textContent = self ? 'a gift to myself' : `with love, ${from || 'someone who cares'}`;
    $('#paper-dear').textContent = self ? `Dear ${to || 'me'},` : `Dear ${to || 'you'},`;
    $('#paper-from').textContent = self ? 'with love, me' : `with love, ${from || '…'}`;
    $('#sum-to').textContent = to || '—';
    $('#sum-from').textContent = from || 'Someone who cares';
    $('#sum-from-row').style.display = self ? 'none' : '';
    $('#sum-rel').textContent = REL_NAMES[relation];
    const n = $$('.note').filter(x => x.value.trim()).length;
    const hasLetter = $('#letter').value.trim().length > 0;
    $('#sum-inside').textContent = `${n} secret${n === 1 ? '' : 's'} · ${hasLetter ? 'a letter' : 'no letter'} · ${photos.length} photo${photos.length === 1 ? '' : 's'}`;
    ptag.classList.add('bump'); clearTimeout(bumpT); bumpT = setTimeout(() => ptag.classList.remove('bump'), 500);
  }
  ['#to', '#from', '#headline', '#letter', '#finale'].forEach(s => $(s).addEventListener('input', updatePreview));
  $$('.note').forEach(n => n.addEventListener('input', updatePreview));

  // Preview lives in the aside on desktop, inside the "Wrap it" step on smaller screens
  function placePreview() {
    const target = innerWidth > 1040 ? $('#preview-slot-desktop') : $('#preview-slot-mobile');
    if (ptag.parentElement !== target) target.appendChild(ptag);
  }
  placePreview(); addEventListener('resize', placePreview);

  // ============================================================
  // Wizard
  // ============================================================
  const panels = $$('.wiz-panel'), prog = $$('#progress li'), panelsWrap = $('#panels');
  const nextBtn = $('#next'), backBtn = $('#back'), foot = $('#wiz-foot'), form = $('#form');
  let step = 0, animating = false;

  function validate(s) {
    if (s === 0 && !$('#to').value.trim()) {
      const fl = $('#to').closest('.fl'); fl.classList.remove('shake'); void fl.offsetWidth; fl.classList.add('shake');
      $('#to').focus(); toast(relation === 'self' ? 'Add your name first' : 'Add their name first'); return false;
    }
    return true;
  }

  function goTo(n, dir) {
    if (animating || n === step || n < 0 || n > 3) return;
    if (dir > 0) for (let s = step; s < n; s++) if (!validate(s)) return;
    animating = true;
    const from = panels[step], to = panels[n];
    const rev = dir < 0;
    const h0 = panelsWrap.offsetHeight;
    panelsWrap.style.height = h0 + 'px';
    from.classList.toggle('rev', rev); from.classList.add('leaving');
    play('swipe');
    setTimeout(() => {
      from.classList.remove('on', 'leaving', 'rev');
      to.classList.toggle('rev', rev); to.classList.add('on');
      step = n; updateChrome(); growNotes(); growLetter();
      const h1 = to.offsetHeight;
      void panelsWrap.offsetHeight; // commit h0 before animating to h1
      panelsWrap.style.height = h1 + 'px';
      setTimeout(() => { panelsWrap.style.height = ''; animating = false; }, 520);
      const top = form.getBoundingClientRect().top + scrollY - 24;
      if (Math.abs(scrollY - top) > 40) scrollTo({ top, behavior: 'smooth' });
      if (n === 3) updatePreview();
    }, 260);
  }

  function updateChrome() {
    prog.forEach((li, i) => { li.classList.toggle('on', i === step); li.classList.toggle('done', i < step); });
    backBtn.hidden = step === 0;
    foot.classList.toggle('last', step === 3);
    $('#wiz-count').textContent = `${step + 1} of 4`;
  }
  nextBtn.addEventListener('click', () => goTo(step + 1, 1));
  backBtn.addEventListener('click', () => goTo(step - 1, -1));
  prog.forEach((li, i) => li.addEventListener('click', () => goTo(i, i > step ? 1 : -1)));
  // Enter in a single-line field advances
  form.addEventListener('keydown', e => {
    const single = (e.target.tagName === 'INPUT' && e.target.type !== 'file') || e.target.classList.contains('one');
    if (e.key === 'Enter' && !e.shiftKey && single && step < 3) { e.preventDefault(); goTo(step + 1, 1); }
  });
  $('#cta-create').addEventListener('click', () => { play('chime'); });

  // ============================================================
  // Photos
  // ============================================================
  const photos = []; // {src, caption}
  const thumbs = $('#thumbs'), drop = $('#drop'), filesInput = $('#files');
  if (!window.CARD_SERVER) drop.closest('.wiz-panel').querySelector('.wiz-sub').append(' Photos travel inside the link, so fewer photos look sharper.');

  async function compress(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const max = 1200, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.82);
    } finally { URL.revokeObjectURL(url); }
  }

  function render() {
    if (!animating) panelsWrap.style.height = '';
    thumbs.innerHTML = '';
    photos.forEach((p, i) => {
      const t = document.createElement('div');
      t.className = 'thumb'; t.style.setProperty('--r', ((i % 2 ? 1 : -1) * rand(1.5, 4)).toFixed(1) + 'deg');
      const img = document.createElement('img'); img.src = p.src; img.alt = '';
      const cap = document.createElement('input'); cap.placeholder = 'Add a caption…'; cap.maxLength = 120; cap.value = p.caption;
      cap.addEventListener('input', () => (p.caption = cap.value));
      const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Remove photo');
      x.addEventListener('click', () => { photos.splice(i, 1); render(); play('whoosh'); });
      t.append(img, cap, x); thumbs.appendChild(t);
    });
    $('#photo-count').textContent = `${photos.length} / 12`;
    updatePreview();
  }

  async function addFiles(list) {
    const files = [...list].filter(f => f.type.startsWith('image/'));
    const room = 12 - photos.length;
    if (!room) return toast('You can add up to 12 photos');
    if (files.length > room) toast(`Only the first ${room} photo(s) were added (max 12)`);
    for (const f of files.slice(0, room)) {
      const ph = document.createElement('div'); ph.className = 'thumb loading'; ph.style.setProperty('--r', '0deg'); ph.textContent = 'Developing…';
      thumbs.appendChild(ph);
      try { photos.push({ src: await compress(f), caption: '' }); play('pop'); }
      catch { toast(`Couldn't read ${f.name}. Try a JPG or PNG`); }
      render();
    }
    sparkleAt(drop, 20);
  }
  filesInput.addEventListener('change', () => { addFiles(filesInput.files); filesInput.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));

  // ============================================================
  // Submit + wrapping ceremony
  // ============================================================
  const btn = $('#create-btn'), err = $('#error'), wrapping = $('#wrapping'), wrapText = $('#wrap-text');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const say = async (t) => { wrapText.classList.add('fade'); await wait(220); wrapText.textContent = t; wrapText.classList.remove('fade'); };

  async function ceremony() {
    wrapping.className = 'wrapping show';
    wrapText.textContent = 'Folding the paper…';
    await wait(350); wrapping.classList.add('p1'); play('paper');
    await wait(900); wrapping.classList.add('p2'); play('whoosh'); say('Tying the ribbon…');
    await wait(650); wrapping.classList.add('p3'); play('whoosh');
    await wait(650); wrapping.classList.add('p4'); play('chime'); say('One perfect bow…');
    await wait(600); wrapping.classList.add('p5'); play('sparkle'); say('Sealed with love.');
    const r = wrapping.querySelector('.wbox').getBoundingClientRect();
    FX.sparkle(r.left + r.width / 2, r.top + 20, 26);
    await wait(900);
  }

  form.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    if (step !== 3) { goTo(step + 1, 1); return; }
    const to = $('#to').value.trim();
    if (!to) { err.textContent = relation === 'self' ? 'Add your name first' : 'Add their name first'; goTo(0, -1); return; }
    const f = fields();
    const body = {
      to, from: relation === 'self' ? to : ($('#from').value.trim() || 'Someone who cares'), relation,
      headline: f.headline.value.trim(), notes: f.notes.map(n => n.value.trim()), letter: f.letter.value, finale: f.finale.value.trim(),
      photos,
    };
    btn.disabled = true;
    Sound.init();
    const anim = ceremony();
    try {
      const req = !window.CARD_SERVER ? CardLink.encode(body).then(code => ({ url: 'gift.html#c=' + code })) : fetch('api/cards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(async res => { const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Something went wrong'); return data; });
      const [data] = await Promise.all([req, anim]);
      wrapping.classList.remove('show');
      done(data.url, to);
    } catch (ex) {
      await anim.catch(() => {});
      wrapping.classList.remove('show');
      err.textContent = ex.message || 'Could not create the surprise. Please try again.';
      play('crack');
    } finally { btn.disabled = false; setTimeout(() => { wrapping.className = 'wrapping'; }, 600); }
  });

  function done(path, to) {
    const url = new URL(path, location.href).href;
    form.hidden = true; $('#aside').hidden = true;
    const r = $('#result'); r.hidden = false;
    $('#r-to').textContent = relation === 'self' ? 'yourself (or open it right now!)' : to;
    $('#link').value = url;
    $('#stub-id').textContent = 'No. ' + path.slice(-8).toUpperCase();
    $('#open').href = path;
    $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(`I made you a little Christmas surprise… open it with sound on\n${url}`);
    // Links that carry photos are too long for a wa.me address: copy the link, then paste it in the chat
    $('#wa').onclick = null;
    if ($('#wa').href.length > 6000) {
      $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent('I made you a little Christmas surprise… open it with sound on');
      $('#wa').onclick = () => { navigator.clipboard.writeText(url).catch(() => {}); toast('Link copied. Paste it into the chat'); };
    }
    if (navigator.share) {
      const ns = $('#native-share'); ns.hidden = false;
      ns.onclick = () => navigator.share({ title: 'A Christmas surprise for you', text: 'Open it with sound on', url }).catch(() => {});
    }
    r.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      play('jingle'); play('pop');
      FX.popper(0, innerHeight, -60, 18, 150, 28); FX.popper(innerWidth, innerHeight, -120, 18, 150, 28);
      setTimeout(() => FX.rain(90), 500);
    }, 450);
  }
  $('#copy').addEventListener('click', async () => {
    const link = $('#link');
    try { await navigator.clipboard.writeText(link.value); } catch { link.select(); document.execCommand('copy'); }
    toast('Link copied. Go make someone smile');
    play('sparkle'); sparkleAt($('#copy'), 16);
  });
  $('#again').addEventListener('click', () => {
    $('#result').hidden = true; form.hidden = false; $('#aside').hidden = false;
    photos.length = 0; render(); $('#to').value = ''; $('#from').value = '';
    applied = null; variant = 0; applyPreset(true);
    panels.forEach(p => p.classList.remove('on')); panels[0].classList.add('on'); step = 0; updateChrome();
    form.scrollIntoView({ behavior: 'smooth' });
  });

  // init
  applyPreset(true);
  updateChrome();
  render();
})();
