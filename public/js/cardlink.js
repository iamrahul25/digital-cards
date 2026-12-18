// Packs a whole card into a URL fragment, so no server has to store it.
// The fragment (#c=...) is never sent to the web host: only people with the link can read it.
const CardLink = (() => {
  const PHOTO_BUDGET = 45000; // characters shared by all photos (WhatsApp messages stop at 65,536)
  const MAX_JSON = 2e6;
  const RELATIONS = ['love', 'friend', 'family', 'special', 'self'];
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

  async function pipe(bytes, stream) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  }
  function toB64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const fromB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

  // Best size/quality that fits the character limit. Falls back to JPEG where WebP can't be written (Safari).
  async function shrink(src, limit) {
    const img = new Image(); img.src = src; await img.decode();
    let out = '';
    for (const [max, q] of [[640, .6], [520, .55], [420, .5], [340, .45], [280, .4], [220, .35], [170, .3], [130, .25], [100, .2]]) {
      const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      out = c.toDataURL('image/webp', q);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', q);
      if (out.length <= limit) break;
    }
    return out;
  }

  function clean(d) {
    return {
      to: str(d.to, 60).trim() || 'You',
      from: str(d.from, 60).trim() || 'Someone who cares',
      relation: RELATIONS.includes(d.relation) ? d.relation : 'love',
      headline: str(d.headline, 200),
      notes: (Array.isArray(d.notes) ? d.notes : []).slice(0, 3).map(n => str(n, 160)).filter(n => n.trim()),
      letter: str(d.letter, 5000),
      finale: str(d.finale, 220),
      photos: (Array.isArray(d.photos) ? d.photos : []).slice(0, 12)
        .filter(p => p && typeof p.src === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.src))
        .map(p => ({ src: p.src, caption: str(p.caption, 120) })),
    };
  }

  async function encode(card) {
    if (!window.CompressionStream) throw new Error('Please update your browser to create a surprise.');
    const photos = [];
    const each = PHOTO_BUDGET / Math.max(1, card.photos.length);
    for (const p of card.photos) photos.push({ src: await shrink(p.src, each), caption: p.caption });
    const bytes = new TextEncoder().encode(JSON.stringify(clean({ ...card, photos })));
    return toB64(await pipe(bytes, new CompressionStream('deflate-raw')));
  }
  async function decode(code) {
    const bytes = await pipe(fromB64(code), new DecompressionStream('deflate-raw'));
    if (bytes.length > MAX_JSON) throw new Error('Card too large');
    return clean(JSON.parse(new TextDecoder().decode(bytes)));
  }
  return { encode, decode };
})();
