// Christmas Surprise — zero-dependency Node server
// Run: node server.js   →  http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const PORT = Number(process.env.PORT) || 4321;
const PUB = path.join(__dirname, 'public');
const DATA = path.join(__dirname, 'data', 'cards');
const MAX_BODY = 40 * 1024 * 1024; // 40 MB (photos are compressed client-side)
fs.mkdirSync(DATA, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.webp': 'image/webp',
};

const RELATIONS = ['love', 'friend', 'family', 'special', 'self'];
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

function sanitize(body) {
  const photos = Array.isArray(body.photos) ? body.photos.slice(0, 12) : [];
  return {
    to: str(body.to, 60).trim() || 'You',
    from: str(body.from, 60).trim() || 'Someone who cares',
    relation: RELATIONS.includes(body.relation) ? body.relation : 'love',
    headline: str(body.headline, 200),
    notes: (Array.isArray(body.notes) ? body.notes : []).slice(0, 3).map(n => str(n, 160)).filter(n => n.trim()),
    letter: str(body.letter, 5000),
    finale: str(body.finale, 220),
    photos: photos
      .filter(p => p && typeof p.src === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(p.src) && p.src.length < 6e6)
      .map(p => ({ src: p.src, caption: str(p.caption, 120) })),
    createdAt: new Date().toISOString(),
  };
}

// ---------- Demo card (illustrated placeholder "photos") ----------
// Each "photo" is a hand-built illustrated scene with film-like bokeh, vignette and grain.
function demoPhoto(sky1, sky2, scene, bokeh = '#ffd79a') {
  const b = Array.from({ length: 14 }, (_, i) =>
    `<circle cx="${(i * 173 + 40) % 600}" cy="${(i * 97 + 30) % 330}" r="${14 + (i * 7) % 26}" fill="${bokeh}" opacity="${0.08 + (i % 4) * 0.05}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky1}"/><stop offset="1" stop-color="${sky2}"/></linearGradient>
    <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
    <radialGradient id="warm" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffb24a" stop-opacity="0"/></radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .12 0"/></filter>
  </defs>
  <rect width="600" height="600" fill="url(#sky)"/>
  <g filter="url(#blur)">${b}</g>
  ${scene}
  <rect width="600" height="600" filter="url(#grain)"/>
  <rect width="600" height="600" fill="url(#vig)"/></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const SCENES = {
  coffee: `<rect y="400" width="600" height="200" fill="#4a2a18"/><rect y="400" width="600" height="10" fill="#6b4026"/>
    <path d="M0 450h600M0 520h600" stroke="#3a1f10" stroke-width="3" opacity=".6"/>
    <g transform="translate(170 270)"><path d="M0 20h120l-12 130a20 20 0 0 1-20 18H32a20 20 0 0 1-20-18z" fill="#f3e9d4"/><path d="M118 50c40 0 40 60 0 60" fill="none" stroke="#f3e9d4" stroke-width="14"/><ellipse cx="60" cy="22" rx="60" ry="12" fill="#5b3320"/><ellipse cx="60" cy="22" rx="60" ry="12" fill="none" stroke="#e6d7b8" stroke-width="4"/><path d="M45 60c10 10 30 10 40 0l-20 30z" fill="#b3202f"/></g>
    <g transform="translate(330 290)"><path d="M0 20h105l-10 112a18 18 0 0 1-18 16H28a18 18 0 0 1-18-16z" fill="#7d1f2e"/><path d="M103 45c34 0 34 52 0 52" fill="none" stroke="#7d1f2e" stroke-width="12"/><ellipse cx="52" cy="22" rx="52" ry="10" fill="#4a2a18"/><ellipse cx="52" cy="22" rx="52" ry="10" fill="none" stroke="#a8384a" stroke-width="4"/></g>
    <g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".45"><path d="M215 250c-15-25 15-35 0-60M245 255c-15-25 15-35 0-60M370 265c-12-22 12-30 0-52"/></g>
    <circle cx="300" cy="120" r="140" fill="url(#warm)" opacity=".5"/>`,
  mountains: `<g fill="#fff" opacity=".8">${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 211) % 600}" cy="${(i * 53) % 220}" r="${1 + (i % 3) * 0.6}"/>`).join('')}</g>
    <circle cx="440" cy="120" r="42" fill="#fff6dc"/><circle cx="440" cy="120" r="90" fill="#fff6dc" opacity=".12"/>
    <path d="M0 380 L120 230 L200 310 L310 170 L430 300 L520 220 L600 290 V600 H0Z" fill="#2c3e66"/>
    <path d="M120 230 L150 268 L132 262 L112 280 L96 260Z M310 170 L350 222 L326 214 L300 236 L280 208Z M520 220 L548 252 L530 248 L512 262 L500 240Z" fill="#eef3ff"/>
    <path d="M0 450 L90 360 L190 430 L300 340 L420 440 L520 380 L600 420 V600 H0Z" fill="#1a2747"/>
    <path d="M0 520 Q150 470 300 510 T600 500 V600 H0Z" fill="#f3f6ff"/>
    <g fill="#0e3b2c">${[60, 110, 470, 530].map(x => `<path d="M${x} 520 l22 -70 l22 70z"/>`).join('')}</g>`,
  sunset: `<circle cx="300" cy="340" r="80" fill="#ffd79a"/><circle cx="300" cy="340" r="170" fill="url(#warm)" opacity=".7"/>
    <rect y="360" width="600" height="240" fill="#5a1623"/>
    <g fill="#ffb24a" opacity=".7">${Array.from({ length: 9 }, (_, i) => `<rect x="${240 + (i % 3) * 14 - i * 3}" y="${375 + i * 22}" width="${120 - i * 9}" height="5" rx="2"/>`).join('')}</g>
    <path d="M0 500 Q300 460 600 510 V600 H0Z" fill="#2b1019"/>
    <g fill="#140a12" transform="translate(255 400)"><circle cx="20" cy="10" r="11"/><path d="M6 24h28l4 60H2z"/><circle cx="66" cy="14" r="10"/><path d="M52 27h26l8 57H48z"/><path d="M32 40l20-6" stroke="#140a12" stroke-width="7"/></g>`,
  music: `<rect width="600" height="600" fill="#2b1019" opacity=".35"/>
    <path d="M0 90 Q150 150 300 100 T600 110" fill="none" stroke="#3a2418" stroke-width="3"/>
    <g>${Array.from({ length: 11 }, (_, i) => { const x = 25 + i * 55, y = 100 + Math.sin(i * 1.1) * 22 + 14; const c = ['#ffd79a', '#ff9e6b', '#ffe9c2'][i % 3]; return `<circle cx="${x}" cy="${y}" r="22" fill="${c}" opacity=".25"/><circle cx="${x}" cy="${y}" r="8" fill="${c}"/>`; }).join('')}</g>
    <g transform="translate(300 360)"><circle r="150" fill="#120a0c"/><g fill="none" stroke="#2c1d1f" stroke-width="2">${[130, 115, 100, 85, 70].map(r => `<circle r="${r}"/>`).join('')}</g>
    <path d="M-120 -60 A135 135 0 0 1 -40 -125" stroke="#fff" stroke-opacity=".25" stroke-width="10" fill="none"/>
    <circle r="48" fill="#b3202f"/><circle r="48" fill="none" stroke="#e9c46a" stroke-width="3"/><circle r="6" fill="#120a0c"/></g>
    <g fill="#e9c46a"><path d="M470 210v-70l40-10v62" stroke="#e9c46a" stroke-width="6" fill="none"/><ellipse cx="462" cy="212" rx="13" ry="10"/><ellipse cx="502" cy="194" rx="13" ry="10"/></g>`,
  christmas: `<rect x="90" y="70" width="420" height="380" rx="10" fill="#0d1830"/>
    <g fill="#fff" opacity=".85">${Array.from({ length: 40 }, (_, i) => `<circle cx="${100 + (i * 137) % 400}" cy="${80 + (i * 61) % 360}" r="${1.5 + (i % 3)}"/>`).join('')}</g>
    <path d="M90 420 Q300 390 510 420 V450 H90Z" fill="#eef3ff"/>
    <path d="M300 70v380M90 260h420" stroke="#5a3320" stroke-width="16"/>
    <rect x="90" y="70" width="420" height="380" rx="10" fill="none" stroke="#6b4026" stroke-width="22"/>
    <rect x="60" y="450" width="480" height="26" rx="6" fill="#7d4a2c"/>
    <g transform="translate(300 300)"><path d="M0 -170 L95 60 H-95Z" fill="#17513c"/><path d="M0 -120 L75 10 H-75Z" fill="#1f6b4f"/>
    <g>${[[-40, -20, '#ffb24a'], [30, -60, '#ff7a3d'], [55, 30, '#ffe9c2'], [-60, 40, '#ffd79a'], [0, 0, '#ff7a3d'], [-15, -95, '#ffe9c2'], [20, 45, '#ffb24a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="14" fill="${c}" opacity=".3"/><circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`).join('')}</g>
    <path d="M0 -192 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2z" fill="#e9c46a"/><circle cy="-180" r="40" fill="url(#warm)"/></g>
    <rect x="330" y="350" width="60" height="45" rx="4" fill="#b3202f"/><rect x="356" y="350" width="8" height="45" fill="#e9c46a"/>
    <rect x="215" y="365" width="50" height="30" rx="4" fill="#e9c46a"/><rect x="236" y="365" width="8" height="30" fill="#7d1f2e"/>`,
};
const DEMO = {
  to: 'Aanya', from: 'Rahul', relation: 'love',
  headline: 'To the one who makes every single day feel like Christmas morning.',
  notes: [
    'Your laugh is my favourite song — I could listen to it on repeat forever.',
    'Every moment with you is a gift I never want to stop unwrapping.',
    'If I could choose again, I would choose you. Every Christmas. Always.',
  ],
  letter: `This year went by so fast, but every best part of it had you in it.\n\nThank you for the late-night talks, the silly jokes, the way you hold my hand when I need it most, and for making ordinary days feel magical.\n\nI wanted to give you something you could open again and again — a little reminder of how loved you are.\n\nHere's to more snowy walks, warm hot chocolates, and a lifetime of memories together.`,
  finale: 'You are my favourite gift — this Christmas and every one after.',
  photos: [
    { src: demoPhoto('#3a1d14', '#8a4a26', SCENES.coffee), caption: 'Our very first date' },
    { src: demoPhoto('#0b1230', '#4a5b8c', SCENES.mountains, '#cfe0ff'), caption: 'That trip to the mountains' },
    { src: demoPhoto('#2b1019', '#e2763c', SCENES.sunset), caption: 'Sunsets are better with you' },
    { src: demoPhoto('#2b1019', '#5a1623', SCENES.music), caption: 'Dancing in the kitchen' },
    { src: demoPhoto('#140a12', '#3a1520', SCENES.christmas), caption: 'Last Christmas together' },
  ],
  createdAt: new Date().toISOString(),
};

// ---------- helpers ----------
function send(res, code, body, type = 'application/json; charset=utf-8', extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function serveFile(res, file) {
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'Not found', 'text/plain');
    send(res, 200, buf, MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', { 'Cache-Control': 'no-cache' });
  });
}

function readBody(req, cb) {
  let size = 0; const chunks = [];
  req.on('data', c => {
    size += c.length;
    if (size > MAX_BODY) { cb(new Error('too large')); req.destroy(); return; }
    chunks.push(c);
  });
  req.on('end', () => { if (size <= MAX_BODY) cb(null, Buffer.concat(chunks).toString('utf8')); });
  req.on('error', cb);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);

  // Create a card
  if (req.method === 'POST' && p === '/api/cards') {
    return readBody(req, (err, raw) => {
      if (err) return send(res, 413, { error: 'Upload too large — try fewer or smaller photos.' });
      let body; try { body = JSON.parse(raw); } catch { return send(res, 400, { error: 'Invalid data' }); }
      const card = sanitize(body);
      const id = crypto.randomBytes(6).toString('base64url');
      fs.writeFile(path.join(DATA, id + '.json'), JSON.stringify(card), e => {
        if (e) return send(res, 500, { error: 'Could not save' });
        send(res, 201, { id, url: `/g/${id}` });
      });
    });
  }

  // Read a card
  const m = p.match(/^\/api\/cards\/([\w-]{3,32})$/);
  if (req.method === 'GET' && m) {
    if (m[1] === 'demo') return send(res, 200, DEMO);
    return fs.readFile(path.join(DATA, m[1] + '.json'), 'utf8', (e, d) =>
      e ? send(res, 404, { error: 'Gift not found' }) : send(res, 200, d));
  }

  // Gift experience page
  if (/^\/g\/[\w-]{3,32}\/?$/.test(p)) return serveFile(res, path.join(PUB, 'gift.html'));

  // Static files
  let file = path.normalize(path.join(PUB, p === '/' ? 'index.html' : p));
  if (!file.startsWith(PUB)) return send(res, 403, 'Forbidden', 'text/plain');
  serveFile(res, file);
});

server.listen(PORT, () => {
  const lan = Object.values(os.networkInterfaces()).flat().find(i => i && i.family === 'IPv4' && !i.internal);
  console.log(`\n🎄 Christmas Surprise is live!\n   Local:   http://localhost:${PORT}\n   Demo:    http://localhost:${PORT}/g/demo`);
  if (lan) console.log(`   Network: http://${lan.address}:${PORT}  (open on your phone, same Wi-Fi)`);
  console.log('');
});
