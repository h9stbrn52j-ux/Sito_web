#!/usr/bin/env node
// Generatore del sito: legge content/site.json e scrive le pagine HTML in docs/.
// Nessuna dipendenza: basta `node build.mjs`.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'docs');
const data = JSON.parse(readFileSync(join(ROOT, 'content/site.json'), 'utf8'));
const { site, projects } = data;

/* ---------- scorciatoie per chi compila site.json a mano ----------
   Un progetto può essere scritto in forma breve:
     { "title": "...", "role": "Director", "year": "2027", "cover": "file.jpg", "video": "https://vimeo.com/..." }
   Qui vengono ricavati da soli indirizzo della pagina, categoria e dati del video. */

function fail(msg) {
  console.error('\nERRORE in content/site.json — ' + msg + '\n');
  process.exit(1);
}

function parseVideo(url, where) {
  const u = String(url).trim();
  let m;
  if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-z]+)|\?h=([0-9a-z]+))?/i)))
    return { provider: 'vimeo', id: m[1], ...(m[2] || m[3] ? { hash: m[2] || m[3] } : {}) };
  if ((m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{6,})/i)))
    return { provider: 'youtube', id: m[1], shorts: /\/shorts\//i.test(u) };
  fail(`${where}: non riconosco questo link video: "${u}". Usa un link Vimeo o YouTube.`);
}

function expandVideo(b, where) {
  const link = b.reel || b.video || b.url;
  const v = parseVideo(link, where);
  const vertical = Boolean(b.reel) || b.vertical === true || (v.shorts && b.vertical !== false);
  const out = { type: 'video', provider: v.provider, id: v.id };
  if (v.hash) out.hash = v.hash;
  out.width = b.width || (vertical ? 1080 : 1920);
  out.height = b.height || (vertical ? 1920 : 1080);
  if (b.thumb) out.thumb = b.thumb;
  if (b.caption) out.caption = b.caption;
  return out;
}

function expandBlocks(blocks, where) {
  return blocks.map((b) => {
    if (typeof b === 'string') return expandVideo({ video: b }, where);
    if (b.type === 'row') return { ...b, items: expandBlocks(b.items, where) };
    if (!b.type && (b.reel || b.video || b.url)) return expandVideo(b, where);
    if (b.type === 'video' && !b.id && b.url) return expandVideo(b, where);
    return b;
  });
}

const slugify = (t) =>
  String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const seen = new Set();
projects.forEach((p, i) => {
  const where = `progetto n. ${i + 1}${p.title ? ` ("${p.title}")` : ''}`;
  if (!p.title) fail(`${where}: manca "title".`);
  if (!p.cover) fail(`${where}: manca "cover" (il nome del file della copertina).`);
  p.kind = p.kind || '';
  p.fullTitle = p.fullTitle || (p.kind ? `${p.title} | ${p.kind}` : p.title);
  p.slug = p.slug || slugify(p.fullTitle);
  if (seen.has(p.slug)) fail(`${where}: esiste già un altro progetto con lo stesso indirizzo "${p.slug}". Cambia titolo o aggiungi "slug".`);
  seen.add(p.slug);
  p.role = p.role || '';
  p.year = String(p.year || '');
  // "category" decide sotto quali filtri della home compare il progetto: può essere una sola
  // voce oppure un elenco, es. ["director", "dop"] per i lavori di cui si firma regia e fotografia.
  if (!p.category) {
    const dir = /director(?! of photography)|regia|regista/i.test(p.role.replace(/director of photography/gi, ''));
    const dop = /director of photography|\bdop\b|\bdp\b|cinematograph/i.test(p.role);
    p.category = /^photo/i.test(p.role) ? 'photography' : dir && dop ? ['director', 'dop'] : dop ? 'dop' : 'director';
  }
  p.categories = Array.isArray(p.category) ? p.category : [p.category];
  p.category = p.categories[0];
  const quick = p.video ? (Array.isArray(p.video) ? p.video : [p.video]).map((v) => (typeof v === 'string' ? { video: v, vertical: p.vertical } : v)) : [];
  p.blocks = expandBlocks([...quick, ...(p.blocks || [])], where);
});
const VERSION = createHash('sha1')
  .update(readFileSync(join(OUT, 'assets/css/style.css')))
  .update(readFileSync(join(OUT, 'assets/js/main.js')))
  .digest('hex')
  .slice(0, 8);

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = (n) => String(n).padStart(2, '0');
const duration = (s) => (s ? `${pad(Math.floor(s / 60))}:${pad(s % 60)}` : '');
const categoryLabel = { director: 'Director', dop: 'Director of Photography', photography: 'Photography' };
// Un'immagine può essere indicata senza estensione (allora servono nome.webp e nome-800.webp)
// oppure come file singolo con estensione (es. "nuovo-video.jpg").
const hasExt = (f) => /\.(jpe?g|png|webp|avif)$/i.test(f);
const imgSrc = (f, small) => (hasExt(f) ? f : `${f}${small ? '-800' : ''}.webp`);
const imgAttrs = (base, f, w) =>
  hasExt(f) ? `src="${base}${f}"` : `src="${base}${f}-800.webp" srcset="${base}${f}-800.webp 800w, ${base}${f}.webp ${w}w"`;
const roleOf = (p) => p.role || categoryLabel[p.category] || '';

function write(path, html) {
  const file = join(OUT, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

/* ---------- pezzi condivisi ---------- */

const NAV = [
  { key: 'work', label: 'Work', href: '' },
  { key: 'vertical-adv', label: 'Vertical ADV', href: 'vertical-adv/' },
  { key: 'about', label: 'About', href: 'about/' },
  { key: 'contact', label: 'Contact', href: 'contact/' },
];

const abs = (f) => `${site.url}/${f}`;
const clip = (t, n = 158) => {
  t = String(t).replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
};
const ld = (o) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>\n`;
const person = () => ({
  '@type': 'Person',
  '@id': `${site.url}/#person`,
  name: site.name,
  url: `${site.url}/`,
  image: abs('assets/img/icon-512.png'),
  email: `mailto:${site.email}`,
  jobTitle: site.roles,
  description: site.descriptionLong,
  address: { '@type': 'PostalAddress', addressCountry: 'IT' },
  knowsAbout: ['Film directing', 'Cinematography', 'Camera operating', 'Commercials', 'Documentary film', 'Narrative fiction'],
  sameAs: site.socials.map((x) => x.url),
});

function layout({ path, root, title, description, image, current, body, bodyClass = '', head = '', keywords = '', ogType = 'website', ogSize = [1200, 630] }) {
  const url = `${site.url}/${path}`;
  const og = `${site.url}/assets/img/og/${image && existsSync(join(OUT, 'assets/img/og', image + '.jpg')) ? image : 'site'}.jpg`;
  const link = (n) =>
    `<a class="nav__link${current === n.key ? ' is-current' : ''}" href="${root}${n.href}"${current === n.key ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`;
  const socials = site.socials
    .map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`)
    .join('');
  return `<!doctype html>
<html lang="en" class="hero-b">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(clip(description))}">
<meta name="keywords" content="${esc(keywords ? `${keywords}, ${site.keywords}` : site.keywords)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1, max-snippet:-1, noai, noimageai">
<meta name="tdm-reservation" content="1">
<meta name="tdm-policy" content="${site.url}/LICENSE.txt">${site.googleVerification ? `\n<meta name="google-site-verification" content="${esc(site.googleVerification)}">` : ''}
<meta name="author" content="${esc(site.name)}">
<meta name="copyright" content="© ${esc(site.name)}. All rights reserved.">
<!-- © ${esc(site.name)}. All rights reserved. Design, code, photographs and films on this site may not be copied or reused without written permission. -->
<link rel="license" href="${site.url}/LICENSE.txt">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${ogType}">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="it_IT">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(clip(description, 200))}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(og)}">${image && og.endsWith(`/${image}.jpg`) ? '' : `\n<meta property="og:image:width" content="${ogSize[0]}">\n<meta property="og:image:height" content="${ogSize[1]}">`}
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(clip(description, 200))}">
<meta name="twitter:image" content="${esc(og)}">
<meta name="theme-color" content="#0a0a0b">
<link rel="icon" href="${root}favicon.ico?v=2" sizes="48x48">
<link rel="icon" type="image/png" sizes="96x96" href="${root}assets/img/icon-96.png?v=2">
<link rel="icon" type="image/png" sizes="192x192" href="${root}assets/img/icon-192.png?v=2">
<link rel="apple-touch-icon" href="${root}assets/img/apple-touch-icon.png?v=2">
<link rel="manifest" href="${root}site.webmanifest">
<link rel="preload" href="${root}assets/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/css/style.css?v=${VERSION}">
<script>document.documentElement.classList.add('js')</script>
${head}</head>
<body class="${bodyClass}" data-root="${root}">
<div class="bgvideo" aria-hidden="true"><video muted playsinline webkit-playsinline loop autoplay preload="auto" disablepictureinpicture disableremoteplayback poster="${root}assets/video/bg-poster.jpg"><source src="${root}assets/video/bg-720.mp4" type="video/mp4" media="(max-width: 720px)"><source src="${root}assets/video/bg.webm" type="video/webm"><source src="${root}assets/video/bg.mp4" type="video/mp4"></video></div>
<a class="skip" href="#main">Skip to content</a>
<header class="header">
  <nav class="nav" aria-label="Main">
    <div class="nav__group nav__group--left">${NAV.slice(0, 2).map(link).join('')}</div>
    <a class="nav__logo" href="${root}" aria-label="${esc(site.name)} — home"><span class="logo" aria-hidden="true"></span></a>
    <div class="nav__group nav__group--right">${NAV.slice(2).map(link).join('')}</div>
    <div class="nav__icons">${[['vimeo', 'Vimeo', '<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M22.4 7.2c-.1 2-1.5 4.8-4.2 8.3-2.8 3.6-5.2 5.4-7.1 5.4-1.2 0-2.2-1.1-3.1-3.4L6.3 11.3C5.6 9 4.9 7.9 4.1 7.9c-.2 0-.8.4-1.8 1.1L1.2 7.6 4.6 4.6C6.1 3.3 7.3 2.6 8 2.5c1.8-.2 2.9 1 3.3 3.6.4 2.8.7 4.6.9 5.3.5 2.3 1.1 3.4 1.7 3.4.5 0 1.2-.8 2.2-2.3 1-1.5 1.5-2.7 1.6-3.5.1-1.3-.4-2-1.6-2-.6 0-1.1.1-1.7.4 1.1-3.6 3.3-5.4 6.5-5.3 2.4.1 3.5 1.6 3.5 4.6Z\"/></svg>'], ['instagram', 'Instagram', '<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"/><circle cx=\"12\" cy=\"12\" r=\"4.2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"/><circle cx=\"17.4\" cy=\"6.6\" r=\"1.1\" fill=\"currentColor\"/></svg>'], ['x', 'X', '<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.18h1.7L7.4 4.73H5.58l11.09 14.45Z\"/></svg>'], ['linkedin', 'LinkedIn', '<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h3.96V21H3V9.75Zm6.45 0h3.8v1.54h.05c.53-1 1.82-2.05 3.75-2.05 4 0 4.75 2.63 4.75 6.06V21h-3.96v-5.05c0-1.2-.02-2.75-1.68-2.75-1.68 0-1.94 1.31-1.94 2.66V21H9.45V9.75Z\"/></svg>']]
      .map(([k, label, svg]) => {
        const so = site.socials.find((x) => x.label.toLowerCase() === k);
        return so ? `<a href="${esc(so.url)}" target="_blank" rel="noopener" aria-label="${label}">${svg}</a>` : '';
      })
      .join('')}</div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
  </nav>
</header>
<div class="menu" id="menu" hidden>
  <nav class="menu__links" aria-label="Menu">${NAV.map(
    (n) => `<a href="${root}${n.href}"${current === n.key ? ' aria-current="page"' : ''}><span class="menu__t">${esc(n.label)}</span></a>`
  ).join('')}</nav>
  <div class="menu__foot"><a href="mailto:${site.email}">${site.email}</a><div class="menu__socials">${socials}</div></div>
</div>
<main id="main">
${body}
</main>
<footer class="footer${current === 'contact' ? ' footer--plain' : ''}">
  ${current === 'contact' ? '' : `<a class="footer__cta" href="${root}contact/">
    <span class="footer__label">${esc(data.contact.headline)}</span>
    <span class="footer__big" data-fit>CONTACT</span>
  </a>`}
  <div class="footer__row">
    <span>© <span data-year>${new Date().getFullYear()}</span> ${esc(site.name)} — All rights reserved</span>
    <a href="mailto:${site.email}">${site.email}</a>
    <div class="footer__socials">${socials}</div>
    <a class="footer__top" href="#top" data-top>Back to top ↑</a>
  </div>
</footer>
<div class="cookie" id="cookie" hidden role="dialog" aria-label="Cookie">
  <p>${esc(site.cookieText)}</p>
  <div class="cookie__actions"><button type="button" data-cookie="yes">Accetta</button><button type="button" data-cookie="no">Rifiuta</button></div>
</div>
<script src="${root}assets/js/main.js?v=${VERSION}" defer></script>
</body>
</html>
`;
}

function card(p, root, { eager = false, index = 0 } = {}) {
  const base = `${root}assets/img/covers/`;
  const hover = p.coverHover
    ? `<img class="card__img card__img--hover" ${imgAttrs(base, p.coverHover, 1600)} sizes="(max-width: 720px) 100vw, 50vw" alt="${esc(p.fullTitle)} — ${esc(site.name)}" loading="lazy" decoding="async">`
    : '';
  return `<a class="card" href="${root}${p.slug}/" data-category="${p.categories.join(' ')}" data-cursor="${p.category === 'photography' ? 'View' : 'Play'}">
  <span class="card__media">
    <img class="card__img" ${imgAttrs(base, p.cover, 1600)} sizes="(max-width: 720px) 100vw, 50vw" width="1600" height="900" alt="${esc(p.fullTitle)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">${hover}
    <span class="card__index">${pad(index + 1)}</span>
  </span>
  <span class="card__caption">
    <span class="card__title">${esc(p.title)}</span>
    <span class="card__meta">${[p.kind, roleOf(p)].filter(Boolean).map(esc).join(' · ')}</span>
    <span class="card__cta">${p.category === 'photography' ? 'View' : 'Watch'}</span>
  </span>
</a>`;
}

/* ---------- blocchi di una pagina progetto ---------- */

function videoBlock(v, root, p) {
  const ratio = `${v.width} / ${v.height}`;
  const vertical = v.height > v.width;
  let href, embed;
  if (v.provider === 'youtube') {
    href = `https://www.youtube.com/watch?v=${v.id}`;
    embed = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1`;
  } else if (v.provider === 'vimeo') {
    href = `https://vimeo.com/${v.id}${v.hash ? '/' + v.hash : ''}`;
    embed = `https://player.vimeo.com/video/${v.id}?${v.hash ? `h=${v.hash}&` : ''}autoplay=1&dnt=1&title=0&byline=0&portrait=0`;
  } else {
    href = v.src;
    embed = v.src;
  }
  const label = v.caption || v.title || p.fullTitle;
  const poster = v.thumb ? `${root}assets/img/${imgSrc(v.thumb)}` : `${root}assets/img/covers/${imgSrc(p.cover)}`;
  return `<figure class="video${vertical ? ' video--vertical' : ''}" style="--ratio:${ratio}">
  <a class="video__frame" href="${esc(href)}" target="_blank" rel="noopener" data-embed="${esc(embed)}" data-cursor="Play" aria-label="Play: ${esc(label)}">
    <img src="${poster}" alt="${esc(label)} — ${esc(roleOf(p) || 'video')} ${esc(site.name)}" loading="lazy" decoding="async">
    <span class="video__play" aria-hidden="true">[ Play ]</span>
    ${v.duration ? `<span class="video__time" aria-hidden="true">${duration(v.duration)}</span>` : ''}
  </a>
  ${v.caption ? `<figcaption>${esc(v.caption)}</figcaption>` : ''}
</figure>`;
}

function imageTag(im, root, sizes, cls = '', alt = '') {
  return `<img${cls ? ` class="${cls}"` : ''} ${imgAttrs(`${root}assets/img/`, im.src, im.width)} sizes="${sizes}" width="${im.width}" height="${im.height}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
}

function renderBlocks(blocks, root, p) {
  // I video verticali consecutivi (singoli o in riga) finiscono in un'unica griglia.
  const isVertical = (b) => b.type === 'video' && b.height > b.width;
  const flat = [];
  for (const b of blocks) {
    if (b.type === 'row' && b.items.every(isVertical)) flat.push(...b.items);
    else flat.push(b);
  }
  const out = [];
  for (let i = 0; i < flat.length; i++) {
    const b = flat[i];
    if (isVertical(b)) {
      const group = [];
      while (i < flat.length && isVertical(flat[i])) group.push(flat[i++]);
      i--;
      out.push(`<div class="reels reels--${Math.min(group.length, 4)}">${group.map((v) => videoBlock(v, root, p)).join('')}</div>`);
    } else if (b.type === 'video') {
      out.push(`<div class="block block--video">${videoBlock(b, root, p)}</div>`);
    } else if (b.type === 'row') {
      const text = b.items.every((x) => x.type === 'text');
      // Testi nella stessa riga che iniziano con il nome della lingua (ENGLISH / ITALIANO)
      // diventano un selettore di lingua: se ne vede uno alla volta.
      const langs = text ? b.items.map((x) => x.html.match(/^\s*<p>\s*([^<]{2,24}?)\s*<\/p>/)) : [];
      if (text && b.items.length > 1 && langs.every(Boolean)) {
        const code = (l) => (/^ita/i.test(l) ? 'it' : /^eng/i.test(l) ? 'en' : l.slice(0, 2).toLowerCase());
        const cap = (l) => l.charAt(0).toUpperCase() + l.slice(1).toLowerCase();
        out.push(`<div class="lang" data-lang>
  <div class="lang__tabs" role="group" aria-label="Language / Lingua">${langs
    .map((m, n) => `<button type="button" class="lang__tab${n === 0 ? ' is-active' : ''}" data-lang-tab="${code(m[1])}" aria-pressed="${n === 0}">${esc(cap(m[1]))}</button>`)
    .join('<span aria-hidden="true">/</span>')}</div>
  ${b.items
    .map((x, n) => `<div class="lang__panel prose" lang="${code(langs[n][1])}" data-lang-panel="${code(langs[n][1])}">${x.html.replace(langs[n][0], '')}</div>`)
    .join('\n  ')}
</div>`);
        continue;
      }
      out.push(`<div class="row${text ? ' row--text' : ''}">${b.items.map((x) => renderBlocks([x], root, p)).join('')}</div>`);
    } else if (b.type === 'text') {
      out.push(`<div class="block block--text prose">${b.html}</div>`);
    } else if (b.type === 'button') {
      out.push(`<div class="block block--button"><a class="btn" href="${root}${b.href}/">${esc(b.label)}</a></div>`);
    } else if (b.type === 'image') {
      out.push(`<figure class="block block--image">${imageTag(b, root, '(max-width: 1100px) 100vw, 1100px', '', `${p.fullTitle} — still, ${site.name}`)}</figure>`);
    } else if (b.type === 'gallery') {
      out.push(
        `<div class="gallery" data-gallery>${b.images
          .map(
            (im, n) =>
              `<a class="gallery__item" href="${root}assets/img/${imgSrc(im.src)}" data-w="${im.width}" data-h="${im.height}" data-cursor="View" aria-label="Open photo ${n + 1}">${imageTag(im, root, '(max-width: 720px) 50vw, 33vw', '', `${p.title} — photo ${n + 1} by ${site.name}`)}</a>`
          )
          .join('')}</div>`
      );
    }
  }
  return out.join('\n');
}

/* ---------- pagine ---------- */

function home() {
  const root = './';
  // in home solo i lavori in elenco, nell'ordine di site.json ("listed": false li tiene fuori, la pagina resta)
  const listed = projects.filter((p) => p.listed !== false);
  const filters = [
    ['all', 'All'],
    ['director', 'Director'],
    ['dop', 'DoP'],
    ['photography', 'Photography'],
  ];
  const count = (k) => (k === 'all' ? listed.length : listed.filter((p) => p.categories.includes(k)).length);
  const covers = listed.map((p) => `assets/img/covers/${imgSrc(p.cover, true)}`);
  const body = `<section class="hero" id="top">
  <div class="hero__meta">
    <span>Lorenzo</span>
    <span class="hero__roles-big" aria-hidden="true">Director <i>&amp;</i> DoP</span>
  </div>
  <h1 class="hero__word" data-fit><span class="sr">${esc(site.name)} — ${site.roles.map(esc).join(', ')} </span><span class="fit" aria-hidden="true">MANGINI</span></h1>
  <div class="hero__ghost" data-fit role="group" aria-label="Filter projects by role"><span class="fit"><button type="button" class="ghost__b" data-ghost="director" aria-pressed="false">Director</button><span class="ghost__dot" aria-hidden="true">&nbsp;·&nbsp;</span><button type="button" class="ghost__b" data-ghost="dop" aria-pressed="false">DoP</button></span></div>
  <p class="hero__roles">Director <i>/</i> DoP</p>
</section>
<section class="work" aria-label="Selected work">
  <div class="filters" role="group" aria-label="Filter projects">
    ${filters
      .filter(([k]) => count(k) > 0)
      .map(
        ([k, l], i) =>
          `<button type="button" class="filter${i === 0 ? ' is-active' : ''}" data-filter="${k}" aria-pressed="${i === 0}">${esc(l)}<sup>${pad(count(k))}</sup></button>`
      )
      .join('\n    ')}
  </div>
  <div class="grid grid--reel" id="grid">
${listed.map((p, i) => card(p, root, { eager: i < 2, index: i })).join('\n')}
  </div>
  ${site.service ? `<a class="service service--quiet" href="${root}${site.service.href}"><span class="service__label">${esc(site.service.label)}</span><span class="service__text">${esc(site.service.text)}</span><span class="service__arrow" aria-hidden="true">→</span></a>` : ''}
</section>`;
  const head = `<script>try{if(!sessionStorage.getItem('lm-intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('has-intro')}catch(e){}</script>
<script type="application/json" id="intro-data">${JSON.stringify(covers)}</script>
<link rel="preload" href="assets/video/bg-poster.jpg" as="image">
${ld({ '@type': 'WebSite', '@id': `${site.url}/#website`, url: `${site.url}/`, name: site.name, alternateName: [site.title, 'lorenzomangini.com'], description: site.description, inLanguage: ['en', 'it'], publisher: { '@id': `${site.url}/#person` } })}${ld(person())}${ld({
    '@type': 'ItemList',
    name: 'Selected work',
    itemListElement: listed.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.fullTitle, url: `${site.url}/${p.slug}/` })),
  })}`;
  write('index.html', layout({ path: '', root, title: site.title, description: site.description, current: 'work', body, bodyClass: 'page-home', head }));
}

// Home a pagina unica: il modello è content/home.html (stile e comportamento), i contenuti vengono da site.json.
// Campi usati dei progetti: kind, role, category, cover, still (sfondo), palette, note (riconoscimenti),
// previewStart (secondo da cui parte l'anteprima), singleVideo, e "label" sui video per scegliere la versione.
function onePageHome() {
  const root = './';
  const listed = projects.filter((p) => p.listed !== false);
  const vids = (bs) => bs.flatMap((b) => (b.type === 'row' ? vids(b.items) : b.type === 'video' && b.id ? [b] : []));
  const pick = (v, keys) => Object.fromEntries(keys.filter((k) => v[k] !== undefined).map((k) => [k, v[k]]));
  const works = [], shots = [], index = [];
  for (const p of listed) {
    const cats = p.categories, vs = vids(p.blocks), v = vs[0];
    const vd = v ? { ...pick(v, ['provider', 'id', 'hash', 'width', 'height']), start: p.previewStart || 6 } : null;
    const multi = vs.length > 1 && !p.singleVideo;
    const note = p.note || '';
    works.push({ videos: multi ? vs.map((b) => ({ ...pick(b, ['provider', 'id', 'hash', 'width', 'height']), label: b.label || b.caption || b.title || '' })) : [], slug: p.slug, title: p.title, kind: p.kind, role: p.role, credits: p.credits || [], note, video: vd });
    const cov = `assets/img/covers/${p.cover}`;
    const st = p.still ? `assets/img/stills/${p.still}` : '';
    const pal = p.palette && p.palette.length ? `<span class="lab pal-h">Palette</span><ol>${p.palette.map((c) => `<li style="--c:${esc(c.hex)};--g:${Math.max(c.share || 0, 0.07)}"><i></i><span>${esc(c.hex)}</span></li>`).join('')}</ol>` : '';
    shots.push(`<a class="shot" id="w-${p.slug}" href="${p.slug}/" data-slug="${p.slug}" data-c="${cats.join(' ')}">
  ${st ? `<img class="still" src="${st}-960.webp" srcset="${st}-960.webp 960w, ${st}-1920.webp 1920w" sizes="100vw" alt="" loading="lazy" decoding="async">` : ''}
  <div class="frame"${vd ? ` data-pv="${esc(JSON.stringify(vd))}"` : ''}><img src="${cov}-800.webp" srcset="${cov}-800.webp 800w, ${cov}.webp 1600w" sizes="(max-width: 820px) 100vw, 80vw" alt="${esc(p.title)}" loading="lazy">
    <span class="play"><span>Watch</span><b></b></span></div>
  <div class="strip pal" aria-label="Palette">${pal}</div>
  <div class="cap"><div><h3>${esc(p.title)}</h3>${note ? `<p class="note"><span aria-hidden="true">✦</span> ${esc(note)}</p>` : ''}</div><p class="lab">${esc(p.kind)}${p.kind && p.role ? ' · ' : ''}${esc(p.role)}${multi ? ` · ${vs.length} video` : ''}</p></div>
</a>`);
    index.push(`<li data-c="${cats.join(' ')}"><a href="#w-${p.slug}"><span class="ix-t">${esc(p.title)}${note ? ' <i aria-label="award">✦</i>' : ''}</span><span class="ix-k lab">${esc(p.kind)}</span></a></li>`);
  }
  const cnt = (k) => (k === 'all' ? listed.length : listed.filter((p) => p.categories.includes(k)).length);
  const filters = [['all', 'All'], ['director', 'Director'], ['dop', 'DoP']].map(([k, l]) => `<button type="button" data-f="${k}" class="${k === 'all' ? 'is-on' : ''}">${l}<sup>${cnt(k)}</sup></button>`).join('');
  const va = projects.find((p) => p.slug === 'vertical-adv');
  const rv = va ? vids(va.blocks).filter((r) => r.thumb) : [];
  const th = (t) => `assets/img/${/\.(jpe?g|webp)$/i.test(t) ? t : `${t}.webp`}`;
  const reels = rv.map((r) => `<button class="reel" type="button" aria-label="Play reel"><img src="${th(r.thumb)}" alt="" loading="lazy"></button>`).join('');
  const reelsData = rv.map((r) => pick(r, ['provider', 'id', 'hash', 'width', 'height', 'title']));
  const clients = (data.vertical && data.vertical.clients) || [];
  const logos = [...clients, ...clients].map((c) => `<img src="assets/img/logos/${esc(c.file)}" alt="${esc(c.name)}" style="height:${Math.round(40 * (c.scale || 1))}px">`).join('');
  const socials = site.socials.map((s) => `<a class="u" href="${esc(s.url)}">${esc(s.label)}</a>`).join(' ');
  // intestazione (descrizione, anteprime social, icone, dati per Google) presa dal layout comune
  const full = layout({ path: '', root, title: site.title, description: site.description, current: 'work', body: '' });
  const meta = full.slice(full.indexOf('<meta name="description"'), full.indexOf('<link rel="preload" href="' + root + 'assets/fonts/archivo.woff2"'));
  const head = meta + ld({ '@type': 'WebSite', '@id': `${site.url}/#website`, url: `${site.url}/`, name: site.name, alternateName: [site.title, 'lorenzomangini.com'], description: site.description, inLanguage: ['en', 'it'] }) +
    ld({ '@type': 'ItemList', name: 'Selected work', itemListElement: listed.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.fullTitle, url: `${site.url}/${p.slug}/` })) }) +
    '<link rel="preload" href="assets/video/color/bg-poster.jpg" as="image">';
  let t = readFileSync(join(ROOT, 'content/home.html'), 'utf8');
  const fill = {
    __HEAD__: head, __TITLE__: esc(site.title), __FILTERS__: filters, __WORKS__: shots.join('\n'), __INDEX__: index.join(''), __REELS__: reels, __LOGOS__: logos,
    __ABOUT__: data.about.html, __ROLES__: site.roles.map(esc).join('<br>'), __LOCATION__: esc(site.location), __SOCIALS__: socials, __EMAIL__: esc(site.email),
    __DATA__: JSON.stringify({ works, reels: reelsData }).replace(/</g, '\\u003c'),
  };
  for (const [k, v] of Object.entries(fill)) {
    if (!t.includes(k)) fail(`content/home.html: manca il segnaposto ${k}.`);
    t = t.split(k).join(v);
  }
  write('index.html', t);
}

function nextOf(p) {
  const list = projects.filter((x) => x.listed !== false);
  const k = list.indexOf(p);
  return k < 0 ? null : list[(k + 1) % list.length];
}

function projectPage(p, i) {
  const root = '../';
  const firstVideo = (function find(bs) {
    for (const b of bs) {
      if (b.type === 'video') return b;
      if (b.type === 'row') {
        const f = find(b.items);
        if (f) return f;
      }
    }
  })(p.blocks);
  const format = p.category === 'photography' ? 'Photography' : firstVideo && firstVideo.height > firstVideo.width ? 'Vertical 9:16' : 'Film';
  const body = `<article class="project" id="top">
  <header class="project__head">
    <a class="back" href="${root}">← All work</a>
    <h1 class="project__title">${esc(p.title)}</h1>
    ${p.kind ? `<p class="project__kind">${esc(p.kind)}</p>` : ''}
    <dl class="project__meta">
      <div><dt>Role</dt><dd>${esc(roleOf(p))}</dd></div>
      ${p.year ? `<div><dt>Year</dt><dd>${esc(p.year)}</dd></div>` : ''}
      <div><dt>Format</dt><dd>${format}</dd></div>
      ${p.subtitle ? `<div><dt>Project</dt><dd>${esc(p.subtitle.replace(/\s*\|.*$/, ''))}</dd></div>` : ''}
    </dl>
  </header>
  <div class="project__body">
${renderBlocks(p.blocks, root, p)}
  </div>
  ${p.credits && p.credits.length ? `<section class="credits" aria-labelledby="credits-title">
    <h2 class="label" id="credits-title">Credits</h2>
    <p>${p.credits.map(esc).join('<br>')}</p>
  </section>` : ''}
  ${(() => { const n = nextOf(p); return n ? `<a class="next" href="${root}${n.slug}/">
    <span class="next__txt"><span class="label">Next project</span><span class="next__title">${esc(n.title)} <span class="next__arrow" aria-hidden="true">→</span></span></span>
    <span class="next__media"><img ${imgAttrs(`${root}assets/img/covers/`, n.cover, 1600)} sizes="320px" alt="" loading="lazy" decoding="async"></span>
  </a>` : ''; })()}
</article>`;
  const credits = (p.credits || []).join('. ').replace(/\.\./g, '.');
  const description = `${p.fullTitle} (${[roleOf(p), p.year].filter(Boolean).join(', ')}). ${credits ? credits + '. ' : ''}From the portfolio of ${site.name}, ${site.tagline}.`;
  const url = `${site.url}/${p.slug}/`;
  const coverUrl = abs(`assets/img/covers/${imgSrc(p.cover)}`);
  const videos = [];
  const photos = [];
  (function collect(bs) {
    for (const b of bs) {
      if (b.type === 'row') collect(b.items);
      if (b.type === 'video') videos.push(b);
      if (b.type === 'image') photos.push(b);
      if (b.type === 'gallery') photos.push(...b.images);
    }
  })(p.blocks);
  const iso = (sec) => `PT${Math.floor(sec / 60)}M${sec % 60}S`;
  const work = {
    '@type': p.category === 'photography' ? 'ImageGallery' : 'CreativeWork',
    '@id': `${url}#work`,
    name: p.fullTitle,
    url,
    description: clip(description, 300),
    image: coverUrl,
    [p.categories.includes('director') || p.category === 'photography' ? 'creator' : 'contributor']: { '@id': `${site.url}/#person` },
    ...(p.year ? { dateCreated: p.year, copyrightYear: Number(p.year) } : {}),
    copyrightHolder: { '@id': `${site.url}/#person` },
    ...(p.category === 'photography'
      ? { image: photos.slice(0, 30).map((im) => ({ '@type': 'ImageObject', contentUrl: abs(`assets/img/${imgSrc(im.src)}`), creator: { '@id': `${site.url}/#person` }, creditText: site.name, copyrightNotice: `© ${site.name}` })) }
      : {}),
  };
  // Google accetta i video solo con la data di caricamento: la abbiamo per quelli Vimeo.
  const videoLd = videos
    .filter((v) => v.uploadDate)
    .map((v) =>
      ld({
        '@type': 'VideoObject',
        name: v.caption || v.title || p.fullTitle,
        description: clip(description, 300),
        thumbnailUrl: v.thumb ? abs(`assets/img/${imgSrc(v.thumb)}`) : coverUrl,
        uploadDate: v.uploadDate,
        ...(v.duration ? { duration: iso(v.duration) } : {}),
        embedUrl: `https://player.vimeo.com/video/${v.id}${v.hash ? `?h=${v.hash}` : ''}`,
        [p.categories.includes('director') ? 'creator' : 'contributor']: { '@id': `${site.url}/#person` },
      })
    )
    .join('');
  const head =
    ld(person()) +
    ld(work) +
    ld({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Work', item: `${site.url}/` },
        { '@type': 'ListItem', position: 2, name: p.fullTitle, item: url },
      ],
    }) +
    videoLd;
  write(
    `${p.slug}/index.html`,
    layout({
      path: `${p.slug}/`,
      root,
      title: `${p.fullTitle} — ${site.name}`,
      description,
      image: p.slug,
      current: p.slug === 'vertical-adv' ? 'vertical-adv' : '',
      head,
      keywords: [p.title, p.kind, roleOf(p), `${site.name} ${p.kind || roleOf(p)}`].filter(Boolean).join(', '),
      ogType: videos.length ? 'video.other' : 'website',
      body,
      bodyClass: `page-project page-${p.category}`,
    })
  );
}

/* ---------- pagina Vertical ADV: una landing a sé, per brand ed eventi ---------- */

// Proporzioni del telefono, in frazioni dell'altezza: larghezza, spessore, raggio degli angoli.
const PH = { w: 0.496, d: 0.0501, r: 0.1017 };
function phoneRim() {
  const { w, d, r } = PH;
  const N = 6, cx = w / 2 - r, cy = 0.5 - r;
  const k = (v) => `calc(var(--h) * ${v.toFixed(5)})`;
  const len = 2 * r * Math.sin(Math.PI / 4 / N) * 1.12;
  const out = [];
  [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([sx, sy, a0]) => {
    for (let i = 0; i < N; i++) {
      const a = a0 + (i + 0.5) * (90 / N);
      const rad = (a * Math.PI) / 180;
      const x = sx * cx + r * Math.cos(rad), y = sy * cy + r * Math.sin(rad);
      out.push(
        `<i class="phone__seg" data-n="${Math.cos(rad).toFixed(3)},${Math.sin(rad).toFixed(3)},0" style="height:${k(len)};top:calc(50% - ${k(len / 2)});transform:translate3d(${k(x)},${k(y)},0) rotateZ(${a.toFixed(2)}deg) rotateY(90deg)"></i>`
      );
    }
  });
  const flat = w - 2 * r;
  out.push(`<i class="phone__cap phone__cap--top" data-n="0,-1,0" style="width:${k(flat)}"></i>`);
  out.push(`<i class="phone__cap phone__cap--bottom" data-n="0,1,0" style="width:${k(flat)}"></i>`);
  return out.join('');
}

function verticalPage(p) {
  const root = '../';
  const v = data.vertical;
  // testo nelle due lingue: se ne vede una alla volta (selettore in alto)
  const t = (o) => (typeof o === 'string' ? esc(o) : `<span data-l-en>${esc(o.en)}</span><span data-l-it lang="it">${esc(o.it)}</span>`);
  const reels = [];
  (function collect(bs) {
    for (const b of bs) {
      if (b.type === 'row') collect(b.items);
      if (b.type === 'video') reels.push(b);
    }
  })(p.blocks);
  const strip = reels.filter((r) => r.thumb).slice(0, 8);
  const insta = site.socials.find((s) => /instagram/i.test(s.label));
  const logo = (c) =>
    `<img src="${root}assets/img/logos/${c.file}" alt="${esc(c.name)}" style="height:${Math.round(46 * (c.scale || 1))}px" decoding="async">`;
  const logos = v.clients.map(logo).join('');

  const body = `<div class="vadv" data-vadv data-l="en" id="top">
<section class="vstage" data-vstage>
  <div class="vstage__sticky">
    <div class="vstage__top">
      <a class="back" href="${root}">← ${t({ en: 'All work', it: 'Tutti i lavori' })}</a>
      <div class="lang__tabs" role="group" aria-label="Language / Lingua">
        <button type="button" class="lang__tab is-active" data-vlang="en" aria-pressed="true">English</button>
        <button type="button" class="lang__tab" data-vlang="it" aria-pressed="false">Italiano</button>
      </div>
    </div>
    <div class="vstage__copy">
      <div class="vpanel is-on" data-vpanel>
        <p class="label">${t(v.label)}</p>
        <h1 class="vadv__title">Vertical ADV</h1>
        <p class="vadv__claim">${t(v.claim)}</p>
        <p class="vadv__sub">${t(v.sub)}</p>
        <div class="vadv__actions">
          <a class="btn btn--solid" href="#vcontact">${t(v.ctaPrimary)}</a>
          <a class="btn" href="#vreels">${t(v.ctaSecondary)} ↓</a>
        </div>
      </div>
      ${v.steps
        .map(
          (s, n) => `<div class="vpanel" data-vpanel>
        <p class="vpanel__n">${pad(n + 1)} <span>/ ${pad(v.steps.length)}</span></p>
        <h2 class="vpanel__title">${t(s.title)}</h2>
        <p class="vpanel__text">${t(s.text)}</p>
      </div>`
        )
        .join('\n      ')}
    </div>
    <div class="vstage__phone" aria-hidden="true">
      <div class="phone" data-phone>
        <div class="phone__face phone__face--front" data-n="0,0,1">
          <div class="phone__screen"><div class="phone__strip">${strip
            .map((r, n) => `<img src="${root}assets/img/${imgSrc(r.thumb)}" alt="" ${n < 2 ? '' : 'loading="lazy" '}decoding="async">`)
            .join('')}</div></div>
          <img class="phone__tex" src="${root}assets/img/phone/front.svg" alt="" decoding="async">
        </div>
        <div class="phone__face phone__face--back" data-n="0,0,-1"><img class="phone__tex" src="${root}assets/img/phone/back.svg" alt="" decoding="async"></div>
        <div class="phone__face phone__face--left" data-n="-1,0,0"><img class="phone__tex" src="${root}assets/img/phone/side-l.svg" alt="" decoding="async"></div>
        <div class="phone__face phone__face--right" data-n="1,0,0"><img class="phone__tex" src="${root}assets/img/phone/side-r.svg" alt="" decoding="async"></div>
        ${phoneRim()}
      </div>
      <i class="phone__shadow"></i>
    </div>
    <div class="vstage__dots" aria-hidden="true">${[0, ...v.steps.map((_, n) => n + 1)].map((n) => `<i${n === 0 ? ' class="is-on"' : ''}></i>`).join('')}</div>
  </div>
</section>

<section class="vclients" aria-label="Clients">
  <h2 class="label">${t(v.clientsTitle)}</h2>
  <div class="marquee"><div class="marquee__track">${logos}<span class="marquee__dup" aria-hidden="true">${logos}</span></div></div>
</section>

<section class="vfeat">
  ${v.features
    .map(
      (f, n) => `<div class="vfeat__item">
    <span class="vfeat__n">${pad(n + 1)}</span>
    <h3>${t(f.title)}</h3>
    <p>${t(f.text)}</p>
  </div>`
    )
    .join('\n  ')}
</section>

<section class="vreels" id="vreels">
  <div class="vreels__head">
    <h2 class="vsection__title">${t(v.reelsTitle)}</h2>
    <div class="vreels__nav"><span>${pad(reels.length)} reels</span><button type="button" data-vreels="-1" aria-label="Previous">←</button><button type="button" data-vreels="1" aria-label="Next">→</button></div>
  </div>
  <div class="vreels__track" data-vreels-track>
${reels.map((r) => videoBlock(r, root, p)).join('\n')}
  </div>
</section>

<section class="vcta" id="vcontact">
  <p class="label">${t(v.cta.label)}</p>
  <h2 class="vcta__title">${t(v.cta.title)}</h2>
  <p class="vcta__text">${t(v.cta.text)}</p>
  <div class="contact__actions">
    <a class="btn btn--solid" href="mailto:${site.email}" data-mail="${site.email}">${t({ en: 'Write me an email', it: 'Scrivimi una email' })}</a>
    <a class="btn" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${encodeURIComponent(site.email)}" target="_blank" rel="noopener">Gmail ↗</a>
    ${insta ? `<a class="btn" href="${esc(insta.url)}" target="_blank" rel="noopener">Instagram ↗</a>` : ''}
    <button class="btn" type="button" data-copy="${site.email}">${site.email}</button>
  </div>
  <p class="contact__status" role="status" aria-live="polite"></p>
</section>
</div>`;

  const description = `Vertical ADV — ${v.claim.en} ${v.sub.en}`;
  const head =
    ld(person()) +
    ld({
      '@type': 'Service',
      name: 'Vertical ADV',
      serviceType: 'Vertical video production for brands and events',
      description: `${v.claim.en} ${v.sub.en}`,
      url: `${site.url}/${p.slug}/`,
      provider: { '@id': `${site.url}/#person` },
      areaServed: 'IT',
    }) +
    ld({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Work', item: `${site.url}/` },
        { '@type': 'ListItem', position: 2, name: 'Vertical ADV', item: `${site.url}/${p.slug}/` },
      ],
    });
  write(
    `${p.slug}/index.html`,
    layout({
      path: `${p.slug}/`,
      root,
      title: `Vertical ADV — ${site.name}`,
      description,
      image: p.slug,
      current: 'vertical-adv',
      head,
      keywords: 'vertical video, vertical ADV, reels, social media campaigns, spot verticali, contenuti verticali, video per brand, video per eventi, 9:16',
      body,
      bodyClass: 'page-vertical',
    })
  );
}

function about() {
  const root = '../';
  const body = `<section class="page" id="top">
  <header class="page__head">
    <p class="label">About me</p>
    <h1 class="page__title" data-fit>ABOUT</h1>
  </header>
  <div class="about">
    <aside class="about__side">
      <dl>
        <div><dt>Name</dt><dd>${esc(site.name)}</dd></div>
        <div><dt>Roles</dt><dd>${site.roles.map(esc).join('<br>')}</dd></div>
        <div><dt>Location</dt><dd>${esc(site.location)}</dd></div>
        <div><dt>Contact</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd></div>
        <div><dt>Follow</dt><dd>${site.socials.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join('<br>')}</dd></div>
      </dl>
    </aside>
    <div class="about__text prose prose--large">
      ${data.about.html}
      <p><a class="btn" href="${root}contact/">${esc(data.about.button)}</a></p>
    </div>
  </div>
</section>`;
  write('about/index.html', layout({ path: 'about/', root, title: `About — ${site.title}`, description: site.descriptionLong, current: 'about', body, bodyClass: 'page-about', ogType: 'profile', keywords: `about ${site.name}, biography, showreel`, head: ld({ '@type': 'ProfilePage', url: `${site.url}/about/`, name: `About ${site.name}`, mainEntity: person() }) }));
}

function contact() {
  const root = '../';
  const body = `<section class="page" id="top">
  <header class="page__head">
    <p class="label">${esc(data.contact.headline)}</p>
    <h1 class="page__title" data-fit>CONTACT</h1>
  </header>
  <div class="contact">
    <div class="contact__side">
      <p class="label">Follow</p>
      <div class="contact__socials">${site.socials.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join('')}</div>
    </div>
    <div class="contact__main">
      <p class="label">Email</p>
      <a class="contact__mail" href="mailto:${site.email}">${site.email}</a>
      <div class="contact__actions">
        <a class="btn btn--solid" href="mailto:${site.email}" data-mail="${site.email}">Write me an email</a>
        <a class="btn" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${encodeURIComponent(site.email)}" target="_blank" rel="noopener">Write with Gmail ↗</a>
        <button class="btn" type="button" data-copy="${site.email}">Copy email</button>
      </div>
      <p class="contact__status" role="status" aria-live="polite"></p>
    </div>
  </div>
</section>`;
  write('contact/index.html', layout({ path: 'contact/', root, title: `Contact — ${site.title}`, description: `Contact ${site.name}, ${site.roles.join(', ')} ${site.location.toLowerCase()}. ${data.contact.headline} Email: ${site.email}`, current: 'contact', body, bodyClass: 'page-contact', keywords: `contact ${site.name}, hire director, hire director of photography, email`, head: ld({ '@type': 'ContactPage', url: `${site.url}/contact/`, name: `Contact ${site.name}`, mainEntity: person() }) }));
}

function notFound() {
  const body = `<section class="page page--center" id="top">
  <p class="label">Error 404 — out of frame</p>
  <h1 class="page__title" data-fit>CUT!</h1>
  <p><a class="btn" href="/">← Back to all work</a></p>
</section>`;
  const html = layout({ path: '404.html', root: '/', title: `404 — ${site.name}`, description: site.description, current: '', body, bodyClass: 'page-404' });
  write('404.html', html.replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"'));
}

function redirect(from, to) {
  write(
    `${from}/index.html`,
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(site.name)}</title><meta name="robots" content="noindex"><link rel="canonical" href="${site.url}/${to}"><meta http-equiv="refresh" content="0; url=../${to}"></head><body><a href="../${to}">Continue</a></body></html>\n`
  );
}

/* ---------- controlli e build ---------- */

const missing = [];
const need = (f) => existsSync(join(OUT, 'assets/img', f)) || missing.push(f);
for (const p of projects) {
  need(`covers/${imgSrc(p.cover)}`);
  const scan = (bs) =>
    bs.forEach((b) => {
      if (b.type === 'row') scan(b.items);
      if (b.type === 'image') need(imgSrc(b.src));
      if (b.type === 'gallery') b.images.forEach((im) => need(imgSrc(im.src)));
      if (b.type === 'video' && b.thumb) need(imgSrc(b.thumb));
    });
  scan(p.blocks);
}
if (missing.length) {
  console.error('Immagini mancanti in docs/assets/img:\n  ' + missing.join('\n  '));
  process.exit(1);
}

onePageHome();
projects.forEach((p, i) => (p.slug === 'vertical-adv' && data.vertical ? verticalPage(p) : projectPage(p, i)));
about();
contact();
notFound();
redirect('home', '');
redirect('me', 'contact/');
redirect('about-me', 'about/');
redirect('about-me-1', 'about/');

const urls = ['', 'about/', 'contact/', ...projects.map((p) => `${p.slug}/`)];
const today = new Date().toISOString().slice(0, 10);
const xml = (t) => esc(t).replace(/'/g, '&apos;');
const pageImages = (p) => {
  const list = [`assets/img/covers/${imgSrc(p.cover)}`];
  (function collect(bs) {
    for (const b of bs) {
      if (b.type === 'row') collect(b.items);
      if (b.type === 'image') list.push(`assets/img/${imgSrc(b.src)}`);
      if (b.type === 'gallery') b.images.forEach((im) => list.push(`assets/img/${imgSrc(im.src)}`));
    }
  })(p.blocks);
  return list;
};
const entry = (u, priority, images = []) =>
  `  <url><loc>${site.url}/${u}</loc><lastmod>${today}</lastmod><priority>${priority}</priority>${images.map((f) => `<image:image><image:loc>${xml(abs(f))}</image:loc></image:image>`).join('')}</url>`;
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${[
    entry('', '1.0', projects.map((p) => `assets/img/covers/${imgSrc(p.cover)}`)),
    entry('about/', '0.8'),
    entry('contact/', '0.7'),
    ...projects.map((p) => entry(`${p.slug}/`, '0.9', pageImages(p))),
  ].join('\n')}\n</urlset>\n`
);
write(
  'site.webmanifest',
  JSON.stringify(
    {
      name: site.title,
      short_name: site.name,
      description: site.description,
      start_url: '/',
      display: 'browser',
      background_color: '#0b1322',
      theme_color: '#0b1322',
      icons: [192, 512].map((n) => ({ src: `/assets/img/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
    },
    null,
    2
  ) + '\n'
);
// Crawler che raccolgono contenuti per addestrare o alimentare sistemi di intelligenza artificiale: esclusi da tutto il sito.
// I motori di ricerca normali (Googlebot, Bingbot…) restano ammessi, così il sito continua a comparire nelle ricerche.
const AI_BOTS = [
  // OpenAI
  'GPTBot', 'ChatGPT-User', 'OAI-SearchBot',
  // Google (addestramento Gemini / AI; non tocca Google Search)
  'Google-Extended', 'GoogleOther', 'GoogleOther-Image', 'GoogleOther-Video', 'Google-CloudVertexBot', 'Google-Agent', 'Google-NotebookLM',
  // Anthropic
  'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'Claude-Web', 'anthropic-ai',
  // Apple, Meta, Amazon, Microsoft/Bing AI
  'Applebot-Extended', 'Meta-ExternalAgent', 'Meta-ExternalFetcher', 'FacebookBot', 'Amazonbot',
  // Perplexity, Mistral, Cohere, DuckDuckGo AI, You.com
  'PerplexityBot', 'Perplexity-User', 'MistralAI-User', 'cohere-ai', 'cohere-training-data-crawler', 'DuckAssistBot', 'YouBot',
  // ByteDance, Common Crawl e raccoglitori di dataset
  'Bytespider', 'CCBot', 'Diffbot', 'ImagesiftBot', 'img2dataset', 'Omgilibot', 'Omgili', 'Timpibot', 'AI2Bot', 'Ai2Bot-Dolma',
  'Kangaroo Bot', 'Webzio-Extended', 'PanguBot', 'Sidetrade indexer bot', 'FriendlyCrawler', 'ICC-Crawler', 'Scrapy', 'VelenPublicWebCrawler',
  'iaskspider/2.0', 'ISSCyberRiskCrawler', 'Brightbot 1.0', 'TikTokSpider', 'Novellum', 'QualifiedBot',
];
write(
  'robots.txt',
  `# Il contenuto di questo sito (film, fotografie, testi, design) non può essere usato
# per addestrare, alimentare o migliorare sistemi di intelligenza artificiale.
# The content of this site may not be used to train, feed or improve AI systems.

${AI_BOTS.map((b) => `User-agent: ${b}`).join('\n')}
Disallow: /

User-agent: *
Allow: /
Disallow: /studio/
Disallow: /anteprima/

Sitemap: ${site.url}/sitemap.xml
`
);
// riserva dei diritti di text and data mining (art. 4 Direttiva UE 2019/790), in formato leggibile dalle macchine
write('.well-known/tdmrep.json', JSON.stringify([{ location: '/*', 'tdm-reservation': 1, 'tdm-policy': `${site.url}/LICENSE.txt` }], null, 2) + '\n');
write(
  'ai.txt',
  `# ${site.name} — AI usage policy\n# Training, fine-tuning or retrieval by AI systems is not permitted. All rights reserved.\nUser-Agent: *\nDisallow: /\nDisallow: *\n`
);
write('.nojekyll', '');
write('CNAME', new URL(site.url).host + '\n');
console.log(`OK — ${urls.length} pagine generate in docs/`);
