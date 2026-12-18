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

const DEMO = require('./public/js/demo.js');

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
  const g = p.match(/^\/g\/([\w-]{3,32})\/?$/);
  if (g) { res.writeHead(302, { Location: `/gift.html?id=${g[1]}` }); return res.end(); }

  // Tell the pages that this server stores cards
  if (p === '/js/mode.js') return send(res, 200, 'window.CARD_SERVER = true;', MIME['.js'], { 'Cache-Control': 'no-cache' });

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
