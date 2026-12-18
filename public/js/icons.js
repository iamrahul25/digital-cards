// Icons — a small set of hand-drawn SVG icons & die-cut "stickers" in the cozy-realistic style.
// All markup here is static and trusted (no user data is ever interpolated), so it is safe to use with innerHTML.
//
//   Icons.svg(name, { size = 24, sticker = false, tilt = -6, cls = '' })  -> SVG string
//   Icons.el(name, opts)                                                   -> SVGElement
//   Icons.names                                                            -> list of available icon names
//
// Line icons: stroke = currentColor (inherit text colour). Stickers: full-colour illustration with a white die-cut
// border and a soft shadow — use for the loader, badges, empty states, captions.
(() => {
  const GOLD = '#e9c46a', GOLD_D = '#b8862b', GOLD_L = '#fff1c9', RED = '#b3202f', RED_L = '#e2574c', RED_D = '#6e0d18', PINE = '#1f6b4e', PINE_D = '#0e3b2c', PINE_L = '#4fa275', CREAM = '#fff8ea', ICE = '#dff1ff';

  // ---- line icons (24×24, drawn with currentColor) ----
  const LINE = {
    gift: `<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M3 6.5h18v3H3zM12 6.5v14M12 6.5c-3.2 0-5.4-1.2-5.4-2.6S8.4 1.6 9.6 2c1.3.5 2.4 2.5 2.4 4.5 0-2 1.1-4 2.4-4.5 1.2-.4 3 .5 3 1.9S15.2 6.5 12 6.5z"/>`,
    snowflake: `<path d="M12 2v20M4.3 7l15.4 10M4.3 17L19.7 7M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5M4.3 7l.9 3.4M4.3 7l3.4-.9M19.7 17l-.9-3.4M19.7 17l-3.4.9M4.3 17l3.4.9M4.3 17l.9-3.4M19.7 7l-3.4-.9M19.7 7l-.9 3.4"/>`,
    tree: `<path d="M12 2.5 7.5 9h2L6 14.5h2.5L5 20h14l-3.5-5.5H18L14.5 9h2z"/><path d="M12 20v2"/>`,
    heart: `<path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.1 4c2 0 3.5 1.1 4.9 2.9C13.4 5.1 14.9 4 16.9 4c3.5 0 5.7 3.6 4.4 7.1-1.8 4.8-9.3 9.4-9.3 9.4z"/>`,
    envelope: `<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M3 6.5l9 7 9-7M3 18l6.5-6M21 18l-6.5-6"/>`,
    sparkle: `<path d="M12 2.5c.6 5.3 2.7 7.4 8 8-5.3.6-7.4 2.7-8 8-.6-5.3-2.7-7.4-8-8 5.3-.6 7.4-2.7 8-8z"/><path d="M19 15.5c.2 1.9 1 2.7 3 3-2 .3-2.8 1.1-3 3-.2-1.9-1-2.7-3-3 2-.3 2.8-1.1 3-3z"/>`,
    firework: `<path d="M12 12v10M12 12l-6-6M12 12l6-6M12 12l-8 1M12 12l8 1M12 12l-4 7M12 12l4 7M12 12V4"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>`,
    speaker: `<path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" fill="currentColor"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.3 7.3 0 0 1 0 10.4"/>`,
    speakerOff: `<path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>`,
    replay: `<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5v4h4"/>`,
    star: `<path d="M12 3l2.6 5.8 6.3.6-4.8 4.2 1.5 6.2L12 16.6 6.4 19.8l1.5-6.2L3.1 9.4l6.3-.6z"/>`,
    arrow: `<path d="M4 12h15M13 6l6 6-6 6"/>`,
    hand: `<path d="M9 11.5V5.2a1.6 1.6 0 1 1 3.2 0v5.3M12.2 10V4a1.6 1.6 0 1 1 3.2 0v6.5M15.4 10.5V6a1.6 1.6 0 1 1 3.2 0v8c0 4-2.7 7.5-6.7 7.5-3.1 0-4.6-1.5-6.1-3.9L3.6 14a1.6 1.6 0 0 1 2.6-1.9L9 15.5"/>`,
    camera: `<path d="M4 8.5h3l1.5-2.5h7L17 8.5h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5z"/><circle cx="12" cy="13.5" r="3.5"/>`,
    quill: `<path d="M20 4c-7 .5-11 4-13 11l-3 5M8.5 14.5c3 .5 6-.5 8-3.5 1.6-2.4 2.3-4.6 2.5-7-2.4.2-4.6.9-7 2.5-3 2-4 5-3.5 8z"/>`,
    sound: `<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>`,
  };

  // ---- full-colour sticker illustrations (viewBox 0 0 100 100). `shape` is the die-cut silhouette path. ----
  const STICKER = {
    gift: {
      shape: 'M22 38h56v46H22z M16 30h68v12H16z',
      art: `<defs><linearGradient id="{u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${RED_L}"/><stop offset="1" stop-color="${RED_D}"/></linearGradient><linearGradient id="{u}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${GOLD_D}"/><stop offset=".4" stop-color="${GOLD_L}"/><stop offset=".7" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD_D}"/></linearGradient></defs>
        <rect x="22" y="42" width="56" height="42" rx="3" fill="url(#{u}b)"/><rect x="22" y="42" width="56" height="42" rx="3" fill="#000" opacity=".12"/>
        <rect x="16" y="30" width="68" height="14" rx="3" fill="url(#{u}b)"/>
        <rect x="43" y="30" width="14" height="54" fill="url(#{u}r)"/>
        <path d="M50 30c-9 0-16-4-16-9s6-8 10-6c4 2 6 10 6 15 0-5 2-13 6-15 4-2 10 1 10 6s-7 9-16 9z" fill="url(#{u}r)" stroke="${GOLD_D}" stroke-width="1.2"/>
        <circle cx="50" cy="29" r="4" fill="${GOLD}" stroke="${GOLD_D}"/>
        <path d="M26 46h8M26 52h4" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>`,
    },
    snowflake: {
      shape: 'M50 6a44 44 0 1 1 0 88a44 44 0 1 1 0-88z',
      art: `<g stroke="${ICE}" stroke-width="4.5" stroke-linecap="round" fill="none"><path d="M50 14v72M19 32l62 36M19 68l62-36"/><path d="M50 14l-7 7M50 14l7 7M50 86l-7-7M50 86l7-7M19 32l2.5 9.5M19 32l9.5-2.5M81 68l-2.5-9.5M81 68l-9.5 2.5M19 68l9.5 2.5M19 68l2.5-9.5M81 32l-9.5-2.5M81 32l-2.5 9.5"/></g>
        <g stroke="#8fc6ea" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M50 14v72M19 32l62 36M19 68l62-36"/></g><circle cx="50" cy="50" r="4" fill="#fff"/>`,
    },
    tree: {
      shape: 'M50 8L28 40h8L22 62h10L18 84h64L68 62h10L64 40h8z M44 84h12v10H44z',
      art: `<defs><linearGradient id="{u}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PINE_L}"/><stop offset="1" stop-color="${PINE_D}"/></linearGradient></defs>
        <rect x="44" y="82" width="12" height="12" fill="#5a3418"/>
        <path d="M50 10L28 42h8L22 64h10L18 86h64L68 64h10L64 42h8z" fill="url(#{u}t)"/>
        <path d="M28 42h8l-4 6zM22 64h10l-5 6zM72 42h-8l4 6zM78 64h-10l5 6z" fill="${PINE_D}" opacity=".5"/>
        <g fill="${RED}"><circle cx="44" cy="52" r="3.4"/><circle cx="60" cy="70" r="3.4"/><circle cx="38" cy="78" r="3"/></g>
        <g fill="${GOLD}"><circle cx="56" cy="46" r="3"/><circle cx="36" cy="66" r="3"/><circle cx="66" cy="82" r="3"/><circle cx="50" cy="34" r="2.6"/></g>
        <path d="M50 4l2.4 5.4 5.8.6-4.4 3.9 1.3 5.7L50 16.7l-5.1 2.9 1.3-5.7-4.4-3.9 5.8-.6z" fill="${GOLD_L}" stroke="${GOLD_D}" stroke-width=".8"/>`,
    },
    heart: {
      shape: 'M50 88S14 66 10 42c-2-14 8-26 21-26 8 0 15 5 19 12 4-7 11-12 19-12 13 0 23 12 21 26-4 24-40 46-40 46z',
      art: `<defs><radialGradient id="{u}h" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff9aa2"/><stop offset=".35" stop-color="${RED_L}"/><stop offset=".8" stop-color="${RED}"/><stop offset="1" stop-color="${RED_D}"/></radialGradient></defs>
        <path d="M50 86S16 65 12 42c-2-13 7-24 19-24 8 0 14 5 19 12 5-7 11-12 19-12 12 0 21 11 19 24-4 23-38 44-38 44z" fill="url(#{u}h)"/>
        <ellipse cx="33" cy="33" rx="8" ry="5" transform="rotate(-30 33 33)" fill="#fff" opacity=".45"/>`,
    },
    envelope: {
      shape: 'M12 26h76v50H12z',
      art: `<defs><linearGradient id="{u}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d1f2e"/><stop offset="1" stop-color="${RED_D}"/></linearGradient></defs>
        <rect x="12" y="26" width="76" height="50" rx="3" fill="url(#{u}e)"/>
        <path d="M12 76L42 50h16l30 26z" fill="#7a1a28"/><path d="M12 28l38 30 38-30z" fill="#a7283a"/>
        <path d="M12 28l38 30 38-30" fill="none" stroke="${GOLD}" stroke-width="1.2" opacity=".6"/>
        <circle cx="50" cy="57" r="8" fill="${RED}" stroke="${RED_D}" stroke-width="1.5"/><circle cx="50" cy="57" r="5" fill="none" stroke="#ff9aa2" stroke-width=".8" opacity=".6"/>`,
    },
    sparkle: {
      shape: 'M50 6c3 22 11 30 34 34-23 4-31 12-34 34-3-22-11-30-34-34 23-4 31-12 34-34z',
      art: `<defs><radialGradient id="{u}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${GOLD_L}"/><stop offset="1" stop-color="${GOLD}"/></radialGradient></defs>
        <path d="M50 10c3 20 10 27 30 30-20 3-27 10-30 30-3-20-10-27-30-30 20-3 27-10 30-30z" fill="url(#{u}s)" stroke="${GOLD_D}" stroke-width=".8"/>
        <path d="M76 62c1 7 3.5 9.5 10 10.5-6.5 1-9 3.5-10 10.5-1-7-3.5-9.5-10-10.5 6.5-1 9-3.5 10-10.5z" fill="${GOLD_L}" stroke="${GOLD_D}" stroke-width=".7"/>`,
    },
    firework: {
      shape: 'M50 8l5 22 18-14-10 20 22-2-20 10 20 10-22-2 10 20-18-14-5 22-5-22-18 14 10-20-22 2 20-10-20-10 22 2-10-20 18 14z',
      art: `<g stroke="${GOLD}" stroke-width="3" stroke-linecap="round"><path d="M50 50V14M50 50l25-25M50 50h36M50 50l25 25M50 50v36M50 50L25 75M50 50H14M50 50L25 25"/></g>
        <g fill="${RED_L}"><circle cx="50" cy="14" r="4"/><circle cx="86" cy="50" r="4"/><circle cx="50" cy="86" r="4"/><circle cx="14" cy="50" r="4"/></g>
        <g fill="${GOLD_L}"><circle cx="75" cy="25" r="3.5"/><circle cx="75" cy="75" r="3.5"/><circle cx="25" cy="75" r="3.5"/><circle cx="25" cy="25" r="3.5"/></g><circle cx="50" cy="50" r="5" fill="#fff"/>`,
    },
    star: {
      shape: 'M50 6l13 28 30 3-22 21 6 30-27-15-27 15 6-30L7 37l30-3z',
      art: `<defs><linearGradient id="{u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GOLD_L}"/><stop offset=".55" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD_D}"/></linearGradient></defs>
        <path d="M50 10l12 26 28 3-21 19 6 28-25-14-25 14 6-28L10 39l28-3z" fill="url(#{u}g)" stroke="${GOLD_D}" stroke-width="1"/>
        <path d="M50 10l12 26 28 3-21 19-19-14z" fill="#fff" opacity=".22"/>`,
    },
    candle: {
      shape: 'M38 40h24v52H38z M50 6c10 14 10 22 0 30-10-8-10-16 0-30z',
      art: `<defs><radialGradient id="{u}f" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#fff5d0"/><stop offset=".4" stop-color="#ffb24a"/><stop offset="1" stop-color="#ff7a3d"/></radialGradient></defs>
        <rect x="38" y="42" width="24" height="50" rx="3" fill="${CREAM}"/><rect x="38" y="42" width="24" height="50" rx="3" fill="#000" opacity=".06"/>
        <path d="M38 44c6 6 10-4 16 2 4 4 8 0 8 0v-2H38z" fill="#f2e3c6"/><path d="M50 30v12" stroke="#4a2a10" stroke-width="2"/>
        <path d="M50 8c9 12 9 20 0 27-9-7-9-15 0-27z" fill="url(#{u}f)"/><path d="M50 20c3 5 3 8 0 11-3-3-3-6 0-11z" fill="#fff" opacity=".8"/>`,
    },
  };

  let uid = 0;
  function svg(name, opts = {}) {
    const { size = 24, sticker = false, tilt = -6, cls = '' } = opts;
    if (sticker && STICKER[name]) {
      const s = STICKER[name], u = 'ic' + (++uid) + '_';
      const art = s.art.replace(/\{u\}/g, u);
      return `<svg class="ico sticker ${cls}" width="${size}" height="${size}" viewBox="-12 -12 124 124" aria-hidden="true" style="transform:rotate(${tilt}deg)">
  <defs><filter id="${u}sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#000" flood-opacity=".45"/></filter></defs>
  <g filter="url(#${u}sh)"><path d="${s.shape}" fill="#fff" stroke="#fff" stroke-width="12" stroke-linejoin="round"/></g>
  <path d="${s.shape}" fill="#fff" stroke="#f1e9dc" stroke-width="12" stroke-linejoin="round"/>
  <path d="${s.shape}" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>
  ${art}
</svg>`;
    }
    const d = LINE[name] || LINE.sparkle;
    return `<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  }
  function el(name, opts) {
    const t = document.createElement('template'); t.innerHTML = svg(name, opts).trim();
    return t.content.firstChild;
  }
  // Fill any <i data-icon="name" data-size data-sticker data-tilt> placeholder in a root
  function mount(root = document) {
    root.querySelectorAll('[data-icon]').forEach(ph => {
      if (ph.childElementCount) return;
      const o = { size: Number(ph.dataset.size) || (ph.dataset.sticker != null ? 72 : 18), sticker: ph.dataset.sticker != null };
      if (ph.dataset.tilt) o.tilt = Number(ph.dataset.tilt);
      ph.appendChild(el(ph.dataset.icon, o));
    });
  }
  window.Icons = { svg, el, mount, names: [...new Set([...Object.keys(LINE), ...Object.keys(STICKER)])] };
})();
