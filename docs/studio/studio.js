/* Studio — il gestionale di lorenzomangini.com
   Legge e scrive content/site.json (e le immagini) direttamente nel repository GitHub del sito.
   Ogni "Pubblica" crea una modifica su main: GitHub ricostruisce il sito in circa un minuto. */

const REPO = 'h9stbrn52j-ux/Sito_web';
const BRANCH = 'main';
const SITE = 'https://lorenzomangini.com';
const IMG = '../assets/img/';
const API = 'https://api.github.com';
const TOKEN_KEY = 'lm-studio-token';
const TOKEN_URL =
  'https://github.com/settings/personal-access-tokens/new?name=Studio%20lorenzomangini.com&description=Gestionale%20del%20sito&target_name=h9stbrn52j-ux&expires_in=366&contents=write&actions=write';

/* ---------------------------------------------------------------- utilità */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s = '') => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clone = (o) => JSON.parse(JSON.stringify(o));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = () => Math.random().toString(36).slice(2, 7);
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
function setPath(o, p, v) {
  const ks = p.split('.');
  const last = ks.pop();
  const t = ks.reduce((a, k) => a[k], o);
  if (v === undefined) delete t[last];
  else t[last] = v;
}
const move = (arr, from, to) => {
  if (to < 0 || to >= arr.length || from === to) return;
  const [x] = arr.splice(from, 1);
  arr.splice(to, 0, x);
};
const slugify = (t) =>
  String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};
const rtf = new Intl.RelativeTimeFormat('it', { numeric: 'auto' });
function ago(date) {
  const s = (new Date(date) - Date.now()) / 1000;
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [u, n] of units) if (Math.abs(s) >= n) return rtf.format(Math.round(s / n), u);
  return 'adesso';
}
const fmtDate = (d) => new Date(d).toLocaleString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* le immagini del sito: senza estensione = nome.webp + nome-800.webp (come fa il generatore) */
const hasExt = (f) => /\.(jpe?g|png|webp|avif)$/i.test(f);
const imgSrc = (f, small) => (hasExt(f) ? f : `${f}${small ? '-800' : ''}.webp`);

/* ---------------------------------------------------------------- icone */

const P = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  lib: '<rect x="3" y="5" width="14" height="14" rx="2"/><path d="M21 7v12a2 2 0 0 1-2 2H7"/><path d="m8.5 9.5 4.5 2.5-4.5 2.5z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  page: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  brush: '<path d="M4 20c2.5 0 4-1.2 4-3.5a2.5 2.5 0 1 1 5 0C13 19 10 21 4 20Z"/><path d="m11.5 14 8-8.5a1.6 1.6 0 0 0-2.3-2.3L9 11"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></g>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  video: '<rect x="2.5" y="5" width="14" height="14" rx="2"/><path d="m16.5 10 5-3v10l-5-3"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  gallery: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  row: '<rect x="3" y="5" width="8" height="14" rx="1.5"/><rect x="13" y="5" width="8" height="14" rx="1.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  star: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>',
  wand: '<path d="m4 20 11-11M14 4v3M12.5 5.5h3M19 9v3M17.5 10.5h3M18 3v1.5"/>',
  split: '<path d="M12 3v18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  rocket: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 21h14"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

/* ---------------------------------------------------------------- stato */

const S = {
  token: null, // la chiave sta solo in memoria, mai salvata in chiaro
  user: null,
  data: null, // la bozza su cui si lavora (tutto site.json)
  baseSha: '', // versione di site.json su GitHub da cui è partita la bozza
  baseCompact: '',
  pending: new Map(), // immagini nuove da pubblicare: percorso in assets/img → { blob, url }
  cache: new Map(), // immagini appena pubblicate (in attesa che il sito si aggiorni)
  changes: [],
  buf: null, // copia di lavoro della pagina di modifica aperta
  bufRoute: '',
  bufDirty: false,
  query: '',
  lastHash: '',
};

const isDirty = () => S.data && JSON.stringify(S.data) !== S.baseCompact;
const imgUrl = (ref, small) => {
  const p = imgSrc(ref, small);
  const hit = S.pending.get(p) || S.cache.get(p) || (small && (S.pending.get(imgSrc(ref)) || S.cache.get(imgSrc(ref))));
  return hit ? hit.url : IMG + p;
};
const coverUrl = (p, small = true) => (p && p.cover ? imgUrl('covers/' + p.cover, small) : '');

/* ---------------------------------------------------------------- archivio locale (bozza) */

const idb = (() => {
  let dbp;
  const open = () =>
    (dbp ||= new Promise((res, rej) => {
      const r = indexedDB.open('lm-studio', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
  const tx = async (mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction('kv', mode);
      const req = fn(t.objectStore('kv'));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  };
  return {
    get: (k) => tx('readonly', (s) => s.get(k)).catch(() => null),
    set: (k, v) => tx('readwrite', (s) => s.put(v, k)).catch(() => null),
    del: (k) => tx('readwrite', (s) => s.delete(k)).catch(() => null),
  };
})();

function persist() {
  if (!S.data) return;
  if (!isDirty() && !S.pending.size) {
    S.changes = [];
    idb.del('draft');
    return;
  }
  idb.set('draft', {
    data: S.data,
    baseSha: S.baseSha,
    changes: S.changes,
    pending: [...S.pending].map(([p, v]) => [p, v.blob]),
    at: Date.now(),
  });
}

function addChange(desc) {
  if (desc && S.changes[S.changes.length - 1] !== desc) S.changes.push(desc);
}

/* ---------------------------------------------------------------- GitHub */

async function gh(path, opts = {}) {
  const r = await fetch(API + path, {
    method: opts.method || 'GET',
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      Authorization: `Bearer ${S.token}`,
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
  });
  if (!r.ok) {
    let msg = '';
    try { msg = (await r.json()).message; } catch {}
    const e = new Error(msg || `Errore ${r.status}`);
    e.status = r.status;
    throw e;
  }
  return r.status === 204 ? null : r.json();
}
const b64dec = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const blobToB64 = (blob) =>
  new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1]);
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(blob);
  });

function friendly(e) {
  if (!navigator.onLine) return 'Sembra che tu sia offline. Controlla la connessione e riprova.';
  if (e.status === 401) return 'La chiave di accesso non è più valida (forse è scaduta). Vai in Impostazioni, scollega e ricollega con una chiave nuova.';
  if (e.status === 403) return 'La chiave di accesso non ha il permesso per questa operazione. Ricreala con "Contents" e "Actions" su "Read and write".';
  if (e.status === 404) return 'Non trovo il sito su GitHub con questa chiave. Ricreala scegliendo il repository Sito_web.';
  if (e.status === 409 || e.status === 422) return 'Il sito è stato modificato nello stesso momento da un\'altra parte. Riprova tra qualche secondo.';
  return e.message || 'Qualcosa è andato storto. Riprova.';
}

async function loadMain() {
  const f = await gh(`/repos/${REPO}/contents/content/site.json?ref=${BRANCH}`);
  const text = b64dec(f.content);
  return { sha: f.sha, data: JSON.parse(text) };
}

/* ---------------------------------------------------------------- immagini */

function loadImg(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('immagine non disponibile'));
    im.src = src;
  });
}
async function toDrawable(src) {
  if (src instanceof Blob) {
    try {
      return await createImageBitmap(src);
    } catch {
      const url = URL.createObjectURL(src);
      try { return await loadImg(url); } catch {
        throw new Error('Non riesco a leggere questa immagine. Usa un file JPG, PNG o WEBP.');
      } finally { URL.revokeObjectURL(url); }
    }
  }
  return src;
}
const dims = (im) => [im.naturalWidth || im.width, im.naturalHeight || im.height];

function draw(im, { ratio = null, maxW = 1920, maxH = 4000 } = {}) {
  const [W, H] = dims(im);
  let sx = 0, sy = 0, sw = W, sh = H;
  if (ratio) {
    if (W / H > ratio) { sw = Math.round(H * ratio); sx = Math.round((W - sw) / 2); }
    else { sh = Math.round(W / ratio); sy = Math.round((H - sh) / 2); }
  }
  let w = Math.min(maxW, sw);
  let h = Math.round((w * sh) / sw);
  if (h > maxH) { h = maxH; w = Math.round((h * sw) / sh); }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
  return c;
}
const toBlob = (c, type, q) => new Promise((r) => c.toBlob(r, type, q));
let webpOk;
async function encode(c, q = 0.84) {
  if (webpOk !== false) {
    const b = await toBlob(c, 'image/webp', q);
    webpOk = Boolean(b && b.type === 'image/webp');
    if (webpOk) return { blob: b, ext: 'webp' };
  }
  return { blob: await toBlob(c, 'image/jpeg', 0.88), ext: 'jpg' };
}
function addPending(path, blob) {
  const old = S.pending.get(path);
  if (old) URL.revokeObjectURL(old.url);
  S.pending.set(path, { blob, url: URL.createObjectURL(blob) });
}

/* Salva un'immagine nel formato che usa il sito. base = percorso dentro assets/img senza estensione.
   single = un solo file (miniature dei video), altrimenti anche la versione piccola -800. */
async function saveImage(base, src, opts = {}) {
  const im = await toDrawable(src);
  const big = draw(im, opts);
  const enc = await encode(big);
  if (enc.ext === 'webp') {
    addPending(base + '.webp', enc.blob);
    if (!opts.single) {
      const small = await encode(draw(im, { ...opts, maxW: 800 }), 0.8);
      addPending(base + '-800.webp', small.blob);
    }
    return { ref: base, width: big.width, height: big.height };
  }
  addPending(base + '.jpg', enc.blob);
  return { ref: base + '.jpg', width: big.width, height: big.height };
}

/* Loghi del carosello: bianchi su trasparente, alti 120 px (come gli altri) */
async function makeLogo(file, white = true) {
  const im = await toDrawable(file);
  const [W, H] = dims(im);
  const s = Math.min(1, 480 / H, 1600 / W);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(W * s)); c.height = Math.max(1, Math.round(H * s));
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height);
  const px = d.data;
  let transparent = false;
  for (let i = 3; i < px.length; i += 4 * 7) if (px[i] < 245) { transparent = true; break; }
  if (!transparent) {
    // sfondo pieno: lo tolgo prendendo il colore degli angoli
    const corners = [0, c.width - 1, (c.height - 1) * c.width, c.height * c.width - 1];
    const bg = [0, 1, 2].map((k) => corners.reduce((a, p) => a + px[p * 4 + k], 0) / 4);
    for (let i = 0; i < px.length; i += 4) {
      const dist = Math.hypot(px[i] - bg[0], px[i + 1] - bg[1], px[i + 2] - bg[2]);
      px[i + 3] = Math.max(0, Math.min(255, ((dist - 22) / 70) * 255));
    }
  }
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++)
    for (let xx = 0; xx < c.width; xx++) {
      const i = (y * c.width + xx) * 4;
      if (white) { px[i] = px[i + 1] = px[i + 2] = 255; }
      if (px[i + 3] > 10) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  if (x1 < 0) throw new Error('Il logo sembra vuoto: prova con un file PNG con lo sfondo trasparente.');
  x.putImageData(d, 0, 0);
  const tw = x1 - x0 + 1, th = y1 - y0 + 1;
  const out = document.createElement('canvas');
  out.height = 120; out.width = Math.max(1, Math.round((tw * 120) / th));
  const o = out.getContext('2d');
  o.imageSmoothingQuality = 'high';
  o.drawImage(c, x0, y0, tw, th, 0, 0, out.width, out.height);
  return toBlob(out, 'image/png');
}

/* ---------------------------------------------------------------- video */

function parseVideo(url) {
  const u = String(url || '').trim();
  let m;
  if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-z]+)|\?h=([0-9a-z]+))?/i)))
    return { provider: 'vimeo', id: m[1], hash: m[2] || m[3] || '' };
  if ((m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{6,})/i)))
    return { provider: 'youtube', id: m[1], shorts: /\/shorts\//i.test(u) };
  return null;
}
const watchUrl = (v) =>
  v.provider === 'youtube' ? (v.height > v.width ? `https://youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`)
  : v.provider === 'vimeo' ? `https://vimeo.com/${v.id}${v.hash ? '/' + v.hash : ''}` : v.src || '';
const isVertical = (v) => v.height > v.width;

async function vimeoInfo(v) {
  try {
    const r = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${v.id}${v.hash ? '/' + v.hash : ''}`)}&width=1280`);
    return r.ok ? r.json() : null;
  } catch { return null; }
}

/* dal link al blocco video. vertical: true/false per forzare, null = capiscilo da solo */
async function videoFromLink(url, vertical = null) {
  const p = parseVideo(url);
  if (!p) throw new Error('Non riconosco questo link. Incolla il link di un video YouTube o Vimeo.');
  const v = { type: 'video', provider: p.provider, id: p.id };
  if (p.hash) v.hash = p.hash;
  let w = 1920, h = 1080;
  if (p.provider === 'vimeo') {
    const j = await vimeoInfo(v);
    if (j) {
      if (j.width && j.height) { w = j.width; h = j.height; }
      if (j.title) v.title = j.title;
      if (j.duration) v.duration = j.duration;
    }
  }
  const vert = vertical ?? (p.shorts || h > w);
  if (vert && !(h > w)) { w = 1080; h = 1920; }
  if (!vert && h > w) { w = 1920; h = 1080; }
  v.width = w; v.height = h;
  return v;
}

/* copertina presa da YouTube o Vimeo */
async function providerImage(v) {
  const urls = [];
  if (v.provider === 'youtube') {
    const b = `https://i.ytimg.com/vi/${v.id}/`;
    urls.push(...(isVertical(v) ? ['oar2.jpg', 'maxresdefault.jpg', 'hq720.jpg', 'hqdefault.jpg'] : ['maxresdefault.jpg', 'hq720.jpg', 'sddefault.jpg', 'hqdefault.jpg']).map((f) => b + f));
  } else if (v.provider === 'vimeo') {
    const j = await vimeoInfo(v);
    if (j && j.thumbnail_url) urls.push(j.thumbnail_url);
  }
  for (const u of urls) {
    try {
      const im = await loadImg(u);
      if (im.naturalWidth > 200) return im;
    } catch {}
  }
  throw new Error('Non riesco a prendere la copertina da ' + (v.provider === 'vimeo' ? 'Vimeo' : 'YouTube') + '. Caricala tu dal computer.');
}
async function autoThumb(v) {
  const im = await providerImage(v);
  const vert = isVertical(v);
  const r = await saveImage(`video/${v.id}-${rand()}`, im, vert ? { ratio: 9 / 16, maxW: 720, single: true } : { ratio: 16 / 9, maxW: 1280, single: true });
  v.thumb = r.ref;
}

/* ---------------------------------------------------------------- testo formattato */

const SAFE_URL = /^(https?:|mailto:|tel:|\/|#|\.\.?\/)/i;
function clean(html) {
  const doc = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html');
  const inline = (n) => {
    if (n.nodeType === 3) return esc(n.textContent).replace(/ /g, ' ');
    if (n.nodeType !== 1) return '';
    const kids = () => [...n.childNodes].map(inline).join('');
    switch (n.tagName) {
      case 'B': case 'STRONG': { const k = kids(); return k.trim() ? `<strong>${k}</strong>` : k; }
      case 'I': case 'EM': { const k = kids(); return k.trim() ? `<em>${k}</em>` : k; }
      case 'BR': return '<br>';
      case 'A': {
        const href = (n.getAttribute('href') || '').trim();
        const k = kids();
        if (!SAFE_URL.test(href)) return k;
        const blank = n.getAttribute('target') === '_blank' || /^https?:/i.test(href);
        return `<a href="${esc(href)}"${blank ? ' target="_blank" rel="noopener"' : ''}>${k}</a>`;
      }
      case 'P': case 'DIV': case 'LI': case 'H1': case 'H2': case 'H3': case 'H4': return kids() + '<br>';
      default: return kids();
    }
  };
  const out = [];
  let buf = '';
  // class="gap" = paragrafo con più spazio sopra (usato nella pagina About)
  const flush = (gap = false) => {
    const t = buf.replace(/^(\s|<br>)+|(\s|<br>)+$/g, '');
    if (t) out.push(`<p${gap ? ' class="gap"' : ''}>${t}</p>`);
    buf = '';
  };
  for (const n of doc.body.firstChild.childNodes) {
    if (n.nodeType === 1 && /^(P|DIV|H[1-6])$/.test(n.tagName)) {
      flush();
      buf = [...n.childNodes].map(inline).join('');
      flush(n.classList.contains('gap'));
    } else if (n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName)) {
      flush();
      const items = [...n.children].map((li) => `<li>${[...li.childNodes].map(inline).join('').replace(/(<br>)+$/, '')}</li>`).join('');
      if (items) out.push(`<${n.tagName.toLowerCase()}>${items}</${n.tagName.toLowerCase()}>`);
    } else buf += inline(n);
  }
  flush();
  return out.join('');
}
const plain = (html) => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent.replace(/\s+/g, ' ').trim(); };
function richEditor(path, html) {
  return `<div class="rich">
    <div class="rich__bar">
      <button type="button" data-cmd="bold" title="Grassetto"><b>B</b></button>
      <button type="button" data-cmd="italic" title="Corsivo"><i>I</i></button>
      <button type="button" data-cmd="link" title="Aggiungi un link">${ic('link').replace('<svg', '<svg width="16" height="16"')}</button>
      <button type="button" data-cmd="unlink" title="Togli il link">Togli link</button>
    </div>
    <div class="rich__ed" contenteditable="true" data-rich="${esc(path)}">${clean(html)}</div>
  </div>`;
}

/* ---------------------------------------------------------------- finestre e messaggi */

function toast(msg, { err = false, ms = 3800, action, onAction } = {}) {
  const box = $('.toasts') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toasts' }));
  $$('.toast:not(.is-busy)', box).forEach((x) => x.remove());
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' is-err' : '') + (ms ? '' : ' is-busy');
  t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
  if (action) t.querySelector('button').onclick = () => { t.remove(); onAction && onAction(); };
  box.appendChild(t);
  if (ms) setTimeout(() => t.remove(), ms);
  return t;
}

function modal({ title, body, foot = '', wide = false, closable = true }) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="modal__box${wide ? ' modal__box--wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal__head"><h2>${esc(title)}</h2>${closable ? `<button class="icon-btn" data-close aria-label="Chiudi">${ic('close')}</button>` : ''}</div>
    <div class="modal__body">${body}</div>
    <div class="modal__foot">${foot}</div>
  </div>`;
  document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape' && closable) { close(); m.dispatchEvent(new Event('closed')); } };
  document.addEventListener('keydown', onKey);
  m.addEventListener('click', (e) => {
    if (closable && (e.target === m || e.target.closest('[data-close]'))) { close(); m.dispatchEvent(new Event('closed')); }
  });
  setTimeout(() => { const f = m.querySelector('input:not([type=checkbox]):not([type=radio]), textarea'); f && f.focus(); }, 30);
  return { el: m, close };
}

function confirmBox(title, text, { ok = 'Conferma', danger = false, cancel = 'Annulla' } = {}) {
  return new Promise((res) => {
    const { el, close } = modal({
      title,
      body: `<p>${text}</p>`,
      foot: `<button class="brk" data-no>${esc(cancel)}</button><button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-yes>${esc(ok)}</button>`,
    });
    el.querySelector('[data-yes]').onclick = () => { close(); res(true); };
    el.querySelector('[data-no]').onclick = () => { close(); res(false); };
    el.addEventListener('closed', () => res(false));
  });
}

/* piccolo modulo in una finestra: fields = [{ name, label, type, value, placeholder, hint, options, required }] */
function askForm({ title, intro = '', fields, ok = 'Conferma', wide = false, check }) {
  return new Promise((res) => {
    const f = (x) => {
      const id = 'f_' + x.name;
      if (x.type === 'checks')
        return `<div class="field"><span class="lbl">${esc(x.label)}</span><div class="checks">${x.options
          .map(([v, l]) => `<label class="check"><input type="checkbox" name="${x.name}" value="${esc(v)}"${(x.value || []).includes(v) ? ' checked' : ''}> ${esc(l)}</label>`)
          .join('')}</div>${x.hint ? `<div class="hint">${x.hint}</div>` : ''}</div>`;
      if (x.type === 'radios')
        return `<div class="field"><span class="lbl">${esc(x.label)}</span><div class="radios">${x.options
          .map(([v, l, d]) => `<label class="radio"><input type="radio" name="${x.name}" value="${esc(v)}"${x.value === v ? ' checked' : ''}><span><b>${esc(l)}</b>${d ? `<span>${esc(d)}</span>` : ''}</span></label>`)
          .join('')}</div></div>`;
      if (x.type === 'check')
        return `<div class="field"><label class="check"><input type="checkbox" name="${x.name}"${x.value ? ' checked' : ''}> ${esc(x.label)}</label>${x.hint ? `<div class="hint">${x.hint}</div>` : ''}</div>`;
      if (x.type === 'file')
        return `<div class="field"><label for="${id}">${esc(x.label)}</label><input class="input" id="${id}" name="${x.name}" type="file" accept="image/*">${x.hint ? `<div class="hint">${x.hint}</div>` : ''}</div>`;
      if (x.type === 'textarea')
        return `<div class="field"><label for="${id}">${esc(x.label)}</label><textarea id="${id}" name="${x.name}" placeholder="${esc(x.placeholder || '')}">${esc(x.value || '')}</textarea>${x.hint ? `<div class="hint">${x.hint}</div>` : ''}</div>`;
      return `<div class="field"><label for="${id}">${esc(x.label)}</label><input id="${id}" name="${x.name}" type="${/codice/i.test(x.label) ? 'password' : 'text'}" ${x.list ? `list="${id}_l"` : ''} value="${esc(x.value || '')}" placeholder="${esc(x.placeholder || '')}" autocomplete="off">${
        x.list ? `<datalist id="${id}_l">${x.list.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>` : ''
      }${x.hint ? `<div class="hint">${x.hint}</div>` : ''}</div>`;
    };
    const { el, close } = modal({
      title,
      wide,
      body: `${intro ? `<p>${intro}</p>` : ''}<div class="err-box" hidden></div><form>${fields.map(f).join('')}<button type="submit" hidden></button></form>`,
      foot: `<button class="brk" data-no>Annulla</button><button class="btn btn--primary" data-yes>${esc(ok)}</button>`,
    });
    const form = el.querySelector('form');
    const submit = async (e) => {
      e && e.preventDefault();
      const out = {};
      for (const x of fields) {
        if (x.type === 'checks') out[x.name] = $$(`input[name="${x.name}"]:checked`, form).map((i) => i.value);
        else if (x.type === 'check') out[x.name] = form.elements[x.name].checked;
        else if (x.type === 'radios') out[x.name] = (form.querySelector(`input[name="${x.name}"]:checked`) || {}).value;
        else if (x.type === 'file') out[x.name] = form.elements[x.name].files[0] || null;
        else out[x.name] = form.elements[x.name].value.trim();
        if (x.required && !out[x.name]) return showErr(`Manca: ${x.label.replace(/\s*\(.*\)$/, '')}.`);
      }
      if (check) {
        const btn = el.querySelector('[data-yes]');
        btn.disabled = true;
        const old = btn.textContent;
        btn.textContent = 'Un attimo…';
        try {
          const msg = await check(out);
          if (msg) { btn.disabled = false; btn.textContent = old; return showErr(msg); }
        } catch (err) { btn.disabled = false; btn.textContent = old; return showErr(err.message || String(err)); }
      }
      close();
      res(out);
    };
    const showErr = (m) => { const b = el.querySelector('.err-box'); b.textContent = m; b.hidden = false; };
    form.addEventListener('submit', submit);
    el.querySelector('[data-yes]').onclick = submit;
    el.querySelector('[data-no]').onclick = () => { close(); res(null); };
    el.addEventListener('closed', () => res(null));
  });
}

function pickFiles(multiple = false) {
  return new Promise((res) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = 'image/*';
    i.multiple = multiple;
    i.onchange = () => res([...i.files]);
    i.click();
  });
}

async function busy(msg, fn) {
  const t = toast(msg, { ms: 0 });
  try { return await fn(); }
  catch (e) { toast(e.message || 'Qualcosa è andato storto.', { err: true, ms: 7000 }); return undefined; }
  finally { t.remove(); }
}

/* ---------------------------------------------------------------- avvio */

/* ---------------------------------------------------------------- sicurezza
   - La chiave di GitHub non è mai salvata in chiaro: sul dispositivo resta solo cifrata (AES-256)
     con il codice dello Studio scelto da te. Senza codice, quello che è salvato non serve a niente.
   - Ogni volta che apri lo Studio chiede il codice; dopo 20 minuti senza usarlo si blocca da solo.
   - Troppi codici sbagliati: attese crescenti, poi la chiave viene cancellata dal dispositivo.
   - Per collegare un altro dispositivo il QR code contiene la chiave cifrata con un codice
     di collegamento mostrato a parte (e valido 10 minuti): il QR da solo è inutile. */

const VAULT_KEY = 'lm-studio-vault';
const TRIES_KEY = 'lm-studio-tries';
const IDLE_MIN = 20;
const ITER = 600000;
const te = new TextEncoder();
const td = new TextDecoder();
const b64u = (u8) => { let s = ''; u8.forEach((c) => (s += String.fromCharCode(c))); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));
async function kdf(secret, salt, iter) {
  const base = await crypto.subtle.importKey('raw', te.encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(secret, obj, iter = ITER) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await kdf(secret, salt, iter);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(obj))));
  const out = new Uint8Array(29 + ct.length);
  out[0] = 1; out.set(salt, 1); out.set(iv, 17); out.set(ct, 29);
  return b64u(out);
}
async function unseal(secret, packed, iter = ITER) {
  const u = unb64u(packed);
  if (u[0] !== 1) throw new Error('formato');
  const key = await kdf(secret, u.slice(1, 17), iter);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(17, 29) }, key, u.slice(29));
  return JSON.parse(td.decode(pt));
}
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function linkCode() {
  const r = crypto.getRandomValues(new Uint8Array(10));
  const c = [...r].map((x) => CODE_ABC[x % 32]).join('');
  return c.slice(0, 5) + '-' + c.slice(5);
}
const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const tries = {
  get: () => { try { return JSON.parse(store.get(TRIES_KEY)) || { n: 0, until: 0 }; } catch { return { n: 0, until: 0 }; } },
  fail() {
    const t = tries.get();
    t.n++;
    if (t.n >= 5) t.until = Date.now() + 30000 * 2 ** (t.n - 5);
    store.set(TRIES_KEY, JSON.stringify(t));
    return t;
  },
  reset: () => store.del(TRIES_KEY),
};
function wipeDevice() {
  store.del(VAULT_KEY);
  store.del(TOKEN_KEY);
  store.del(TRIES_KEY);
  S.token = null;
}

/* blocco automatico dopo un po' che non lo usi */
let lastActive = Date.now();
['pointerdown', 'keydown', 'scroll'].forEach((ev) => document.addEventListener(ev, () => (lastActive = Date.now()), { passive: true, capture: true }));
setInterval(() => {
  if (S.token && !S.publishing && Date.now() - lastActive > IDLE_MIN * 60000) lockNow();
}, 20000);
function lockNow() {
  if (!store.get(VAULT_KEY) || !S.token) return;
  S.token = null;
  const { el, close } = modal({ title: 'Studio bloccato', closable: false, body: unlockForm(), foot: '' });
  bindUnlock(el, () => { close(); toast('Bentornato.'); });
}

const app = $('#app');

function screen(title, lead, inner) {
  app.innerHTML = `<div class="login"><div class="login__box">
    <div class="login__brand"><div class="brand__mark"></div><span class="brand__name">Lorenzo Mangini <small>STUDIO</small></span></div>
    <h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${inner}</div></div>`;
}
function unlockForm(err = '') {
  return `<div class="err-box"${err ? '' : ' hidden'}>${esc(err)}</div>
    <form class="login__form" data-unlock>
      <input class="input" name="c" type="password" placeholder="Codice dello Studio" autocomplete="current-password" required>
      <button class="btn btn--primary" type="submit">Sblocca</button>
    </form>
    <p class="lead" style="margin-top:16px;font-size:13px"><button class="brk" type="button" data-forgot>Ho dimenticato il codice</button></p>`;
}
function bindUnlock(root, onOk) {
  const form = root.querySelector('[data-unlock]');
  const err = root.querySelector('.err-box');
  const show = (m) => { err.textContent = m; err.hidden = !m; };
  setTimeout(() => form.c.focus(), 50);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const t = tries.get();
    if (t.until > Date.now()) return show(`Troppi tentativi sbagliati: riprova tra ${Math.ceil((t.until - Date.now()) / 1000)} secondi.`);
    const btn = form.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Controllo…';
    try {
      const v = await unseal(form.c.value, store.get(VAULT_KEY));
      S.token = v.t;
      tries.reset();
      lastActive = Date.now();
      onOk();
    } catch {
      btn.disabled = false;
      btn.textContent = 'Sblocca';
      const f = tries.fail();
      form.c.value = '';
      if (f.n >= 10) {
        wipeDevice();
        return viewLogin('Troppi codici sbagliati: per sicurezza ho tolto la chiave da questo dispositivo. Ricollegalo.');
      }
      show(f.n >= 5 ? `Codice sbagliato. Per sicurezza aspetta ${Math.round((f.until - Date.now()) / 1000)} secondi prima di riprovare.` : `Codice sbagliato (${f.n} di 10: dopo 10 tentativi la chiave viene tolta da questo dispositivo).`);
    }
  };
  root.querySelector('[data-forgot]').onclick = async () => {
    if (!(await confirmBox('Hai dimenticato il codice?', 'Tolgo la chiave da questo dispositivo: poi lo ricolleghi con il QR code da un altro dispositivo già collegato, oppure con una chiave nuova di GitHub. Le modifiche non pubblicate restano.', { ok: 'Togli la chiave', danger: true }))) return;
    wipeDevice();
    location.hash = '';
    location.reload();
  };
}

function viewUnlock() {
  screen('Studio bloccato', 'Inserisci il codice dello Studio che hai scelto per questo dispositivo.', unlockForm());
  bindUnlock(app, boot);
}

/* scelta del codice dello Studio per questo dispositivo */
function viewSetPin(then, lead = '') {
  screen(
    'Scegli il codice dello Studio',
    lead || 'Te lo chiederò ogni volta che apri lo Studio su questo dispositivo. Protegge la chiave di accesso: senza il codice, quello che resta salvato qui è illeggibile. Non è la password di GitHub.',
    `<div class="err-box" hidden></div>
    <form data-pin>
      <div class="field"><label>Codice (almeno 8 caratteri)</label><input class="input" name="a" type="password" autocomplete="new-password" required></div>
      <div class="field"><label>Ripetilo</label><input class="input" name="b" type="password" autocomplete="new-password" required></div>
      <p class="lead" style="font-size:13px;margin:0 0 16px">Consiglio: una parola che ricordi più qualche numero (es. <i>spiga</i> + anno + un simbolo). Puoi usare lo stesso codice su tutti i tuoi dispositivi.</p>
      <button class="btn btn--primary" type="submit">Salva il codice</button>
    </form>`
  );
  const form = $('[data-pin]');
  const err = $('.err-box');
  setTimeout(() => form.a.focus(), 50);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const a = form.a.value, b = form.b.value;
    const show = (m) => { err.textContent = m; err.hidden = false; };
    if (a.length < 8) return show('Il codice deve avere almeno 8 caratteri.');
    if (a !== b) return show('I due codici non sono uguali.');
    if (/^(.)\1+$/.test(a) || /^(12345678|password|00000000|87654321)/i.test(a)) return show('Questo codice è troppo facile da indovinare.');
    form.querySelector('button').disabled = true;
    store.set(VAULT_KEY, await seal(a, { t: S.token }));
    store.del(TOKEN_KEY);
    tries.reset();
    then();
  };
}

/* arrivo da un QR code di collegamento */
function viewReceive(packed) {
  let left = 5;
  screen(
    'Collega questo dispositivo',
    'Scrivi il <b>codice di collegamento</b> che vedi sotto il QR code sull\'altro dispositivo (10 caratteri).',
    `<div class="err-box" hidden></div>
    <form class="login__form" data-recv>
      <input class="input" name="c" type="text" placeholder="XXXXX-XXXXX" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" required style="font-family:var(--mono);letter-spacing:.12em;text-transform:uppercase">
      <button class="btn btn--primary" type="submit">Collega</button>
    </form>`
  );
  const form = $('[data-recv]');
  const err = $('.err-box');
  setTimeout(() => form.c.focus(), 50);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const show = (m) => { err.textContent = m; err.hidden = false; };
    form.querySelector('button').disabled = true;
    try {
      const v = await unseal(normCode(form.c.value), packed);
      if (!v.exp || Date.now() > v.exp) throw Object.assign(new Error(), { expired: true });
      S.token = v.t;
      viewSetPin(boot, 'Ultimo passo: scegli il codice dello Studio per questo dispositivo. Te lo chiederò ogni volta che lo apri.');
    } catch (x) {
      form.querySelector('button').disabled = false;
      if (x.expired) return show('Questo QR code è scaduto (vale 10 minuti). Generane uno nuovo sull\'altro dispositivo.');
      left--;
      if (left <= 0) { screen('QR code non più valido', 'Troppi tentativi. Genera un nuovo QR code sull\'altro dispositivo e inquadralo di nuovo.', ''); return; }
      show(`Codice sbagliato. Ti restano ${left} tentativi.`);
    }
  };
}

async function start() {
  // lo Studio non si apre dentro altre pagine (protezione contro i siti che lo incorniciano)
  if (window.top !== window.self) { document.body.innerHTML = ''; return; }
  if (!window.crypto || !crypto.subtle) {
    screen('Browser non supportato', 'Apri lo Studio con Safari, Chrome, Firefox o Edge aggiornati.', '');
    return;
  }
  const m = location.hash.match(/^#connect=([\w-]+)/);
  if (m) {
    history.replaceState(null, '', location.pathname); // il link non resta nella barra degli indirizzi
    if (store.get(VAULT_KEY)) store.del(VAULT_KEY);
    return viewReceive(m[1]);
  }
  if (store.get(VAULT_KEY)) return viewUnlock();
  const legacy = store.get(TOKEN_KEY); // chiave salvata in chiaro dalla prima versione dello Studio: la cifro
  if (legacy) {
    S.token = legacy;
    return viewSetPin(boot, 'Ho rinforzato la sicurezza dello Studio: da ora la chiave di accesso resta cifrata su questo dispositivo. Scegli un codice: te lo chiederò ogni volta che apri lo Studio.');
  }
  return viewLogin();
}

async function boot() {
  app.innerHTML = `<div class="loading"><div><div class="brand__mark"></div>Apro lo Studio…</div></div>`;
  try {
    await gh(`/repos/${REPO}`);
    S.user = await gh('/user').catch(() => null);
    const main = await loadMain();
    S.baseSha = main.sha;
    S.baseCompact = JSON.stringify(main.data);
    S.data = main.data;
    const d = await idb.get('draft');
    let conflict = false;
    if (d && d.data) {
      for (const [p, blob] of d.pending || []) addPending(p, blob);
      if (d.baseSha === S.baseSha) {
        S.data = d.data;
        S.changes = d.changes || [];
      } else conflict = d;
    }
    if (!location.hash || location.hash === '#') history.replaceState(null, '', '#/dashboard');
    shell();
    route();
    if (conflict) resolveDraftConflict(conflict, main);
  } catch (e) {
    if (e.status === 401 || e.status === 404) {
      wipeDevice();
      return viewLogin(friendly(e));
    }
    screen('Non riesco ad aprire lo Studio', esc(friendly(e)), '<a class="btn btn--primary" href="">Riprova</a>');
  }
}

async function resolveDraftConflict(d) {
  const keep = await confirmBox(
    'Il sito è cambiato nel frattempo',
    'Hai delle modifiche non pubblicate, ma intanto il sito è stato aggiornato da un\'altra parte (per esempio da Claude). <br><br><strong>Riparti dalla versione aggiornata</strong> per non perdere quegli aggiornamenti: le tue modifiche non pubblicate andranno rifatte. Se invece le tieni, quando pubblichi sostituiranno gli aggiornamenti fatti da altre parti.',
    { ok: 'Tieni le mie modifiche', cancel: 'Riparti dalla versione aggiornata' }
  );
  if (keep) {
    S.data = d.data;
    S.changes = d.changes || [];
    toast('Ho ripreso le tue modifiche non pubblicate.');
  } else {
    S.pending.clear();
    S.changes = [];
  }
  persist();
  render();
}

/* ---------------------------------------------------------------- accesso */

function viewLogin(error = '') {
  app.innerHTML = `<div class="login"><div class="login__box">
    <div class="login__brand"><div class="brand__mark"></div><span class="brand__name">Lorenzo Mangini <small>STUDIO</small></span></div>
    <h1>Collega lo Studio</h1>
    <p class="lead">Lo Studio modifica il tuo sito direttamente su GitHub, dove è salvato. Serve una chiave di accesso, da creare una volta sola su questo dispositivo: ci vogliono due minuti.</p>
    ${error ? `<div class="err-box">${esc(error)}</div>` : ''}
    <div class="notice"><span class="notice__dot"></span><p><strong>Hai già collegato lo Studio su un altro dispositivo?</strong> Lì apri <b>Impostazioni → Collega un altro dispositivo</b>, inquadra il QR code con la fotocamera e scrivi il codice di collegamento: non serve creare una chiave nuova.</p></div>
    <ol class="howto">
      <li><b>Apri la pagina di GitHub per creare la chiave</b> (entra con il tuo account se te lo chiede).<br>
        <a class="btn btn--primary" href="${TOKEN_URL}" target="_blank" rel="noopener">${ic('ext')} Crea la chiave su GitHub</a></li>
      <li><b>Compila queste voci</b> (potrebbero essere già compilate):
        <ul>
          <li><b>Repository access</b>: scegli <i>Only select repositories</i> e seleziona <b>Sito_web</b></li>
          <li><b>Permissions → Contents</b>: <i>Read and write</i></li>
          <li><b>Permissions → Actions</b>: <i>Read and write</i></li>
          <li><b>Expiration</b>: 1 anno (366 giorni) va bene; alla scadenza ne crei una nuova</li>
        </ul>
        Non dare altri permessi: lo Studio non ne ha bisogno.
        Poi premi <b>Generate token</b> in fondo alla pagina.</li>
      <li><b>Copia la chiave</b> (inizia con <code>github_pat_</code>) e incollala qui sotto.</li>
    </ol>
    <form class="login__form">
      <input class="input" name="t" type="password" placeholder="Incolla qui la chiave" autocomplete="off" spellcheck="false" required>
      <button class="btn btn--primary" type="submit">Collega</button>
    </form>
    <p class="lead" style="margin-top:16px;font-size:13px">Subito dopo sceglierai un codice dello Studio: la chiave resta salvata solo su questo dispositivo, cifrata con quel codice.</p>
  </div></div>`;
  $('.login__form').onsubmit = async (e) => {
    e.preventDefault();
    const t = e.target.t.value.trim();
    if (!/^(github_pat_|ghp_|gho_)/.test(t)) return viewLogin('Questa non sembra una chiave di GitHub: deve iniziare con github_pat_. Ricopiala per intero.');
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Controllo…';
    S.token = t;
    try {
      await gh(`/repos/${REPO}`);
    } catch (err) {
      S.token = null;
      return viewLogin(friendly(err));
    }
    viewSetPin(boot);
  };
}

/* ---------------------------------------------------------------- impaginazione generale */

const NAV = [
  ['dashboard', 'Dashboard', 'dash'],
  ['contenuti', 'Contenuti', 'lib'],
  ['vertical', 'Vertical ADV', 'phone'],
  ['pagine', 'Pagine', 'page'],
  ['info', 'Personalizzazione', 'brush'],
  ['cronologia', 'Cronologia', 'history'],
];

function shell() {
  const name = (S.data.site && S.data.site.name) || 'Il mio sito';
  app.innerHTML = `
  <header class="top">
    <button class="icon-btn only-mobile" data-act="menu" aria-label="Menu">${ic('menu')}</button>
    <a class="brand" href="#/dashboard"><span class="brand__mark"></span><span class="brand__name">Studio<small>LORENZO MANGINI</small></span></a>
    <form class="search" role="search"><input type="search" placeholder="Cerca tra i tuoi lavori" aria-label="Cerca tra i tuoi lavori">${ic('search')}</form>
    <div class="top__actions">
      <button class="icon-btn only-mobile" data-act="search" aria-label="Cerca">${ic('search')}</button>
      <a class="btn btn--ghost hide-mobile" href="${SITE}" target="_blank" rel="noopener">${ic('ext')} Vedi il sito</a>
      <button class="btn btn--primary publish" data-act="publish">${ic('rocket')}<span class="lbl">Pubblica</span><span class="badge" hidden></span></button>
      <a class="avatar" href="#/impostazioni" title="Impostazioni">${S.user && S.user.avatar_url ? `<img src="${esc(S.user.avatar_url)}" alt="">` : ''}</a>
    </div>
  </header>
  <aside class="side">
    <div class="side__me">
      <div class="side__pic"><img src="${IMG}icon-512.png?v=2" alt=""></div>
      <div class="side__label">Il tuo sito</div>
      <div class="side__name">${esc(name)}</div>
      <a class="side__site" href="${SITE}" target="_blank" rel="noopener">lorenzomangini.com ↗</a>
    </div>
    <nav class="nav">${NAV.map(([k, l, i]) => `<a href="#/${k}" data-nav="${k}">${ic(i)}<span>${l}</span></a>`).join('')}</nav>
    <nav class="nav"><a href="#/impostazioni" data-nav="impostazioni">${ic('gear')}<span>Impostazioni</span></a><a href="${SITE}" target="_blank" rel="noopener">${ic('ext')}<span>Vedi il sito</span></a></nav>
    <div class="side__foot">Le modifiche vanno online quando premi «Pubblica».</div>
  </aside>
  <main class="main" id="main"></main>
  <div class="toasts"></div>`;

  $('.search').onsubmit = (e) => { e.preventDefault(); };
  $('.search input').addEventListener('input', (e) => {
    S.query = e.target.value.trim();
    if (!location.hash.startsWith('#/contenuti')) location.hash = '#/contenuti';
    else render();
  });
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('pointerdown', onGrip);
  // i pulsanti dell'editor di testo non devono togliere la selezione dal testo
  document.addEventListener('mousedown', (e) => { if (e.target.closest('[data-cmd]')) e.preventDefault(); });
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch {}
}

function updateChrome() {
  const dirty = isDirty();
  const btn = $('.publish');
  if (btn) {
    btn.disabled = !dirty;
    const b = btn.querySelector('.badge');
    b.hidden = !dirty;
    b.textContent = Math.max(1, S.changes.length);
  }
  const key = (location.hash.slice(2).split(/[/?]/)[0] || 'dashboard').replace('lavoro', 'contenuti');
  $$('[data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === key));
}

/* ---------------------------------------------------------------- navigazione */

const EDIT_ROUTES = ['lavoro', 'vertical', 'pagine', 'info'];
function parseHash() {
  const [path] = location.hash.slice(2).split('?');
  const parts = path.split('/').map(decodeURIComponent);
  return { name: parts[0] || 'dashboard', arg: parts[1] || '' };
}

window.addEventListener('hashchange', () => {
  if (!S.data) return;
  const r = parseHash();
  const editKey = EDIT_ROUTES.includes(r.name) ? `${r.name}/${r.name === 'lavoro' ? r.arg : ''}` : '';
  if (S.bufDirty && editKey !== S.bufRoute) {
    if (!window.confirm('Hai modifiche non salvate in questa pagina. Vuoi uscire senza salvarle?')) {
      history.replaceState(null, '', S.lastHash);
      return;
    }
    S.bufDirty = false;
  }
  document.body.classList.remove('menu-open');
  route();
  window.scrollTo(0, 0);
});
window.addEventListener('beforeunload', (e) => {
  if (S.bufDirty || S.publishing) { e.preventDefault(); e.returnValue = ''; }
});

function route() {
  const r = parseHash();
  S.lastHash = location.hash || '#/dashboard';
  if (EDIT_ROUTES.includes(r.name)) {
    const key = `${r.name}/${r.name === 'lavoro' ? r.arg : ''}`;
    if (S.bufRoute !== key || !S.buf) {
      S.buf = clone(S.data);
      S.bufRoute = key;
      S.bufDirty = false;
    }
  } else {
    S.buf = null;
    S.bufRoute = '';
    S.bufDirty = false;
  }
  render();
}

function render() {
  if (!S.data || !$('#main')) return;
  const r = parseHash();
  const views = { dashboard: vDashboard, contenuti: vContenuti, lavoro: vLavoro, vertical: vVertical, pagine: vPagine, info: vInfo, cronologia: vCronologia, impostazioni: vImpostazioni };
  const v = views[r.name] || vDashboard;
  const main = $('#main');
  const y = window.scrollY;
  main.innerHTML = v(r.arg);
  window.scrollTo(0, y);
  updateChrome();
  afterRender(r);
}

function noticeBar() {
  if (!isDirty()) return '';
  const n = Math.max(1, S.changes.length);
  return `<div class="notice"><span class="notice__dot"></span><p><strong>${n === 1 ? '1 modifica' : n + ' modifiche'} non ancora online.</strong> Il sito pubblico cambia quando premi «Pubblica».</p>
    <button class="brk" data-act="discard">Scarta</button><button class="btn btn--primary btn--sm" data-act="publish">${ic('rocket')} Pubblica</button></div>`;
}

function saveBar() {
  return `<div class="savebar"><span class="state${S.bufDirty ? ' is-dirty' : ''}">${S.bufDirty ? '● Non salvato' : 'Tutto salvato'}</span>
    <button class="btn btn--ghost" data-act="buf-undo"${S.bufDirty ? '' : ' disabled'}>Annulla modifiche</button>
    <button class="btn btn--primary" data-act="buf-save"${S.bufDirty ? '' : ' disabled'}>Salva</button></div>`;
}
function touchBuf() {
  if (!S.bufDirty) {
    S.bufDirty = true;
    $$('.savebar').forEach((s) => (s.outerHTML = saveBar()));
  }
}
function saveBuf(desc) {
  const before = S.data;
  // titolo completo ricalcolato se cambiano titolo o tipo
  S.buf.projects.forEach((p) => {
    const old = before.projects.find((o) => o.slug === p.slug);
    if (old && (old.title !== p.title || old.kind !== p.kind)) p.fullTitle = p.kind ? `${p.title} | ${p.kind}` : p.title;
  });
  S.data = clone(S.buf);
  S.bufDirty = false;
  addChange(desc);
  persist();
  render();
  toast('Salvato. Ricordati di premere «Pubblica» per metterlo online.', { action: 'Pubblica', onAction: publish });
}

/* ---------------------------------------------------------------- dashboard */

function vDashboard() {
  const d = S.data;
  const listed = d.projects.filter((p) => p.listed !== false);
  const hidden = d.projects.filter((p) => p.listed === false && p.slug !== 'vertical-adv');
  const va = d.projects.find((p) => p.slug === 'vertical-adv');
  const reels = va ? flatVideos(va.blocks).length : 0;
  setTimeout(loadDeployStatus, 0);
  return `<div class="page">
    <div class="head"><div><p class="kicker">Studio</p><h1>Dashboard del sito</h1></div></div>
    ${noticeBar()}
    <div class="cards">
      <section class="card">
        <h2>Stato del sito</h2>
        <div id="deploy-status"><div class="status"><i></i> Controllo…</div></div>
        <div class="card__foot"><a class="btn btn--sm" href="${SITE}" target="_blank" rel="noopener">${ic('ext')} Apri il sito</a><a class="brk" href="#/cronologia">Cronologia</a></div>
      </section>
      <section class="card">
        <h2>In numeri</h2>
        <div class="stat-row">
          <div class="stat"><b>${listed.length}</b><span>Lavori in home</span></div>
          <div class="stat"><b>${hidden.length}</b><span>Nascosti</span></div>
          <div class="stat"><b>${reels}</b><span>Reel Vertical ADV</span></div>
          <div class="stat"><b>${(d.vertical && d.vertical.clients.length) || 0}</b><span>Loghi</span></div>
        </div>
      </section>
      <section class="card">
        <h2>Cosa vuoi fare?</h2>
        <div class="quick">
          <button class="btn" data-act="new-project">${ic('plus')} Aggiungi un nuovo lavoro</button>
          <button class="btn" data-act="go" data-to="#/vertical/reel">${ic('phone')} Aggiungi un reel</button>
          <button class="btn" data-act="go" data-to="#/vertical/loghi">${ic('star')} Aggiungi un logo</button>
          <button class="btn" data-act="go" data-to="#/contenuti">${ic('lib')} Cambia l'ordine dei lavori</button>
        </div>
      </section>
      <section class="card">
        <h2>Primi lavori in home</h2>
        <ul class="mini-list">${listed
          .slice(0, 5)
          .map((p, i) => `<li><img src="${coverUrl(p)}" alt="" loading="lazy"><div class="t"><b>${esc(p.title)}</b><span>${String(i + 1).padStart(2, '0')} · ${esc(p.kind || p.role || '')}</span></div><a class="icon-btn icon-btn--sm" href="#/lavoro/${encodeURIComponent(p.slug)}" aria-label="Modifica">${ic('edit')}</a></li>`)
          .join('')}</ul>
        <div class="card__foot"><a class="brk" href="#/contenuti">Vedi tutti</a></div>
      </section>
    </div>
  </div>`;
}

async function loadDeployStatus() {
  const box = $('#deploy-status');
  if (!box) return;
  try {
    const j = await gh(`/repos/${REPO}/actions/workflows/deploy.yml/runs?per_page=1`);
    const r = j.workflow_runs[0];
    if (!box.isConnected) return;
    if (!r) { box.innerHTML = '<div class="status is-ok"><i></i> Online</div>'; return; }
    if (r.status !== 'completed')
      box.innerHTML = `<div class="status is-run"><i></i> Pubblicazione in corso…</div><p style="margin-top:8px">Di solito ci vuole circa un minuto.</p>`;
    else if (r.conclusion === 'success')
      box.innerHTML = `<div class="status is-ok"><i></i> Online</div><p style="margin-top:8px">Ultimo aggiornamento ${esc(ago(r.updated_at))}:<br><span style="color:var(--text)">${esc((r.display_title || '').slice(0, 90))}</span></p>`;
    else
      box.innerHTML = `<div class="status is-err"><i></i> L'ultima pubblicazione non è andata a buon fine</div><p style="margin-top:8px">Capita quando GitHub ha un problema momentaneo. Il sito resta com'era prima.</p><button class="btn btn--sm" data-act="redeploy">Riprova la pubblicazione</button>`;
    if (r.status !== 'completed') setTimeout(loadDeployStatus, 6000);
  } catch (e) {
    box.innerHTML = `<div class="status"><i></i> Stato non disponibile</div><p style="margin-top:8px">${esc(e.status === 403 ? 'La chiave non può leggere lo stato delle pubblicazioni (permesso Actions).' : friendly(e))}</p>`;
  }
}

/* ---------------------------------------------------------------- contenuti */

const CATS = [['director', 'Director'], ['dop', 'DoP'], ['photography', 'Photography']];
const catsOf = (p) => (Array.isArray(p.category) ? p.category : p.category ? [p.category] : []);
function counts(p) {
  let v = 0, i = 0;
  const walk = (bs) => bs.forEach((b) => {
    if (b.type === 'row') walk(b.items);
    else if (b.type === 'video') v++;
    else if (b.type === 'image') i++;
    else if (b.type === 'gallery') i += b.images.length;
  });
  walk(p.blocks || []);
  return [v ? `${v} video` : '', i ? `${i} foto` : ''].filter(Boolean).join(' · ') || '—';
}

function vContenuti() {
  const all = S.data.projects;
  const tab = new URLSearchParams(location.hash.split('?')[1] || '').get('f') || 'tutti';
  const q = S.query.toLowerCase();
  const rows = all
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => (tab === 'home' ? p.listed !== false : tab === 'nascosti' ? p.listed === false : true))
    .filter(({ p }) => !q || [p.title, p.kind, p.role].join(' ').toLowerCase().includes(q));
  const sortable = tab === 'tutti' && !q;
  const n = { tutti: all.length, home: all.filter((p) => p.listed !== false).length, nascosti: all.filter((p) => p.listed === false).length };
  let homeN = 0;
  return `<div class="page">
    <div class="head"><div><p class="kicker">Contenuti</p><h1>I tuoi lavori</h1></div><span class="head__sp"></span>
      <button class="btn btn--primary" data-act="new-project">${ic('plus')} Nuovo lavoro</button></div>
    ${noticeBar()}
    <div class="tabs">${[['tutti', 'Tutti'], ['home', 'In home'], ['nascosti', 'Nascosti']]
      .map(([k, l]) => `<a href="#/contenuti?f=${k}" class="${tab === k ? 'is-active' : ''}">${l}<span class="count">${n[k]}</span></a>`)
      .join('')}</div>
    ${q ? `<p class="lead" style="margin:16px 0 0">Risultati per «${esc(S.query)}» · <button class="brk" data-act="clear-search">Mostra tutti</button></p>` : ''}
    ${rows.length ? `<table class="table">
      <thead><tr><th class="c-drag"></th><th class="c-num">#</th><th>Lavoro</th><th class="c-vis">Visibilità</th><th class="c-cat">Categoria</th><th class="c-count">Contenuti</th><th class="c-ord hide-mobile">Ordine</th></tr></thead>
      <tbody data-sort="projects" ${sortable ? '' : 'data-nosort'}>
      ${rows
        .map(({ p, i }) => {
          const special = p.slug === 'vertical-adv';
          const pos = p.listed !== false ? String(++homeN).padStart(2, '0') : '—';
          const edit = special ? '#/vertical' : `#/lavoro/${encodeURIComponent(p.slug)}`;
          return `<tr class="row" data-idx="${i}">
            <td class="c-drag">${sortable ? `<span class="grip" title="Trascina per cambiare l'ordine">${ic('grip')}</span>` : ''}</td>
            <td class="c-num">${pos}</td>
            <td><div class="work">
              <a class="work__thumb" href="${edit}"><img src="${coverUrl(p)}" alt="" loading="lazy">${p.coverHover ? '<em>2 cop.</em>' : ''}</a>
              <div class="work__txt">
                <a class="work__title" href="${edit}">${esc(p.title)}</a>
                <div class="work__sub">${esc([p.kind, p.role].filter(Boolean).join(' · ') || '—')}</div>
                <div class="work__tools">
                  <a class="icon-btn icon-btn--sm" href="${edit}" title="Modifica">${ic('edit')}</a>
                  <a class="icon-btn icon-btn--sm" href="${SITE}/${esc(p.slug)}/" target="_blank" rel="noopener" title="Vedi sul sito">${ic('ext')}</a>
                  ${special ? '' : `<button class="icon-btn icon-btn--sm is-danger" data-act="p-del" data-i="${i}" title="Elimina">${ic('trash')}</button>`}
                </div>
              </div></div></td>
            <td class="c-vis">${special
              ? '<span class="chip chip--hi">Nel menu</span>'
              : `<button class="vis ${p.listed !== false ? 'is-on' : 'is-off'}" data-act="p-vis" data-i="${i}" title="Cambia visibilità">${ic(p.listed !== false ? 'eye' : 'eyeoff')} ${p.listed !== false ? 'In home' : 'Nascosto'}</button>`}</td>
            <td class="c-cat">${special ? '<span class="chip">Pagina speciale</span>' : catsOf(p).map((c) => `<span class="chip">${esc((CATS.find((x) => x[0] === c) || [c, c])[1])}</span>`).join('') || '<span class="c-muted">auto</span>'}</td>
            <td class="c-count c-muted">${counts(p)}</td>
            <td class="c-ord hide-mobile">${sortable ? `<button class="icon-btn icon-btn--sm" data-act="mv" data-list="projects" data-i="${i}" data-d="-1" title="Sposta su"${i === 0 ? ' disabled' : ''}>${ic('up')}</button><button class="icon-btn icon-btn--sm" data-act="mv" data-list="projects" data-i="${i}" data-d="1" title="Sposta giù"${i === all.length - 1 ? ' disabled' : ''}>${ic('down')}</button>` : ''}</td>
          </tr>`;
        })
        .join('')}
      </tbody></table>` : `<div class="empty">${ic('lib')}<p>Nessun lavoro qui.</p></div>`}
    <p class="lead" style="margin-top:18px;font-size:13px">L'ordine di questa lista è l'ordine della home (i lavori nascosti non compaiono ma la loro pagina resta raggiungibile dal link). Trascina le righe o usa le frecce per spostarle.</p>
  </div>`;
}

async function newProject() {
  const v = await askForm({
    title: 'Nuovo lavoro',
    intro: 'Compila l\'essenziale: tutto il resto lo potrai aggiungere e cambiare subito dopo.',
    fields: [
      { name: 'title', label: 'Titolo (obbligatorio)', required: true, placeholder: 'es. Forge' },
      { name: 'kind', label: 'Tipo di lavoro', placeholder: 'es. Commercial, Trailer, Documentary, Reel', list: ['Commercial', 'Spot', 'Trailer', 'Teaser', 'Documentary', 'Short Film', 'Music Video', 'Reel', 'Photos'] },
      { name: 'role', label: 'Il tuo ruolo', placeholder: 'es. Director & DoP', list: ['Director', 'Director of Photography', 'Director & DoP', 'Camera Operator', 'Photographer'] },
      { name: 'cats', label: 'Categoria (per i filtri della home)', type: 'checks', options: CATS, value: [] },
      { name: 'video', label: 'Link del video principale (YouTube o Vimeo)', placeholder: 'https://vimeo.com/…' },
      { name: 'cover', label: 'Copertina', type: 'file', hint: 'Se non la carichi la prendo dal video. Meglio orizzontale (16:9).' },
      { name: 'pos', label: 'Dove metterlo in home', type: 'radios', value: 'top', options: [['top', 'In cima', 'Il primo lavoro che si vede'], ['bottom', 'In fondo', 'Dopo tutti gli altri']] },
    ],
    ok: 'Crea il lavoro',
    check: async (o) => {
      if (!o.cover && !o.video) return 'Serve una copertina o il link di un video (da cui prendo la copertina).';
      if (o.video && !parseVideo(o.video)) return 'Il link del video non sembra di YouTube o Vimeo.';
      return '';
    },
  });
  if (!v) return;
  await busy('Creo il lavoro…', async () => {
    const full = v.kind ? `${v.title} | ${v.kind}` : v.title;
    let slug = slugify(full) || 'lavoro';
    const taken = new Set(S.data.projects.map((p) => p.slug));
    for (let n = 2; taken.has(slug); n++) slug = `${slugify(full)}-${n}`;
    const p = { slug, title: v.title, kind: v.kind, fullTitle: full, role: v.role };
    if (v.cats.length) p.category = v.cats.length === 1 ? v.cats[0] : v.cats;
    p.blocks = [];
    let video = null;
    if (v.video) {
      video = await videoFromLink(v.video);
      try { await autoThumb(video); } catch {}
      p.blocks.push(video);
    }
    if (v.cover) {
      p.cover = (await saveImage(`covers/${slug}-${rand()}`, v.cover, { ratio: 16 / 9, maxW: 1600 })).ref.replace(/^covers\//, '');
    } else {
      const im = await providerImage(video);
      p.cover = (await saveImage(`covers/${slug}-${rand()}`, im, { ratio: 16 / 9, maxW: 1600 })).ref.replace(/^covers\//, '');
    }
    if (v.pos === 'top') S.data.projects.unshift(p);
    else S.data.projects.push(p);
    addChange(`Nuovo lavoro: ${v.title}`);
    persist();
    location.hash = `#/lavoro/${encodeURIComponent(slug)}`;
    toast('Lavoro creato. Completa i dettagli e poi pubblica.');
  });
}

/* ---------------------------------------------------------------- dettagli di un lavoro */

function vLavoro(slug) {
  const pi = S.buf.projects.findIndex((p) => p.slug === slug);
  if (pi < 0) return `<div class="page"><div class="empty">${ic('lib')}<p>Questo lavoro non esiste più.</p><a class="btn" href="#/contenuti">Torna ai contenuti</a></div></div>`;
  if (slug === 'vertical-adv') { setTimeout(() => (location.hash = '#/vertical'), 0); return ''; }
  const p = S.buf.projects[pi];
  const pre = `projects.${pi}`;
  const cats = catsOf(p);
  const firstVideo = flatVideos(p.blocks)[0];
  return `<div class="page">
    <div class="head">
      <a class="icon-btn head__back" href="#/contenuti" aria-label="Indietro">${ic('back')}</a>
      <div><p class="kicker">Dettagli del lavoro</p><h1>${esc(p.title || 'Senza titolo')}</h1></div>
      <span class="head__sp"></span>${saveBar()}
    </div>
    ${noticeBar()}
    <div class="edit">
      <div>
        <h2 class="section-title">Dettagli</h2>
        <div class="field"><label>Titolo (obbligatorio)</label><input type="text" data-f="${pre}.title" value="${esc(p.title)}" maxlength="100" data-count><span class="count">${(p.title || '').length}/100</span></div>
        <div class="grid2">
          <div class="field"><label>Tipo di lavoro</label><input type="text" data-f="${pre}.kind" value="${esc(p.kind)}" placeholder="es. Commercial"></div>
          <div class="field"><label>Il tuo ruolo</label><input type="text" data-f="${pre}.role" value="${esc(p.role)}" placeholder="es. Director & DoP"></div>
        </div>
        <div class="grid2">
          <div class="field"><label>Anno</label><input type="text" data-f="${pre}.year" value="${esc(p.year || '')}" placeholder="es. 2026" inputmode="numeric"></div>
          <div class="field"><span class="lbl">Categoria (filtri della home)</span><div class="checks" data-cats="${pre}">${CATS.map(
            ([k, l]) => `<label class="check"><input type="checkbox" value="${k}"${cats.includes(k) ? ' checked' : ''}> ${l}</label>`
          ).join('')}</div></div>
        </div>
        <div class="field"><label>Crediti (uno per riga)</label><textarea data-f="${pre}.credits" data-type="lines" rows="5" placeholder="Directed by Lorenzo Mangini">${esc((p.credits || []).join('\n'))}</textarea>
          <div class="hint">Compaiono in fondo alla pagina del lavoro.</div></div>

        <h2 class="section-title">Visibilità</h2>
        <div class="radios" data-vis="${pre}">
          <label class="radio"><input type="radio" name="vis" value="on"${p.listed !== false ? ' checked' : ''}><span><b>In home</b><span>Compare tra i lavori della home e nei filtri.</span></span></label>
          <label class="radio"><input type="radio" name="vis" value="off"${p.listed === false ? ' checked' : ''}><span><b>Nascosto</b><span>Non compare in home, ma la pagina resta raggiungibile dal suo link.</span></span></label>
        </div>

        <h2 class="section-title">Contenuti della pagina</h2>
        <p class="section-help">Video, foto e testi che si vedono aprendo il lavoro, dall'alto in basso. Trascinali dalla maniglia o usa le frecce per cambiarne l'ordine.</p>
        ${blocksEditor(`${pre}.blocks`, p.slug)}
      </div>

      <div class="edit__side">
        <div class="preview">
          <div class="preview__img"><img src="${coverUrl(p, false)}" alt="Copertina"><div class="over">
            <button class="btn btn--sm btn--primary" data-act="upload" data-kind="cover" data-p="${pre}">${ic('upload')} Cambia copertina</button></div></div>
          <div class="preview__body">
            <div class="lbl">Link della pagina</div><a href="${SITE}/${esc(p.slug)}/" target="_blank" rel="noopener">${SITE.replace('https://', '')}/${esc(p.slug)}/</a>
            <div class="lbl">Titolo completo</div><div class="val">${esc(p.kind ? `${p.title} | ${p.kind}` : p.title)}</div>
            ${firstVideo ? `<button class="btn btn--sm" data-act="cover-from-video" data-p="${pre}">${ic('wand')} Copertina dal video</button>` : ''}
          </div>
        </div>
        <div class="card">
          <h3>Seconda copertina</h3>
          <p>Facoltativa: appare quando si passa il mouse sulla copertina in home.</p>
          <div class="upl">${p.coverHover
            ? `<div class="upl__tile"><img src="${imgUrl('covers/' + p.coverHover, true)}" alt=""><button class="icon-btn icon-btn--sm x" data-act="hover-del" data-p="${pre}" title="Togli">${ic('close')}</button></div>`
            : ''}<button class="upl__tile" data-act="upload" data-kind="hover" data-p="${pre}"><span>${ic('upload')}${p.coverHover ? 'Sostituisci' : 'Carica'}</span></button></div>
        </div>
        <div class="card">
          <h3>Zona pericolosa</h3>
          <p>Elimina il lavoro dal sito (pagina compresa).</p>
          <button class="btn btn--danger btn--sm" data-act="p-del-edit" data-slug="${esc(p.slug)}">${ic('trash')} Elimina questo lavoro</button>
        </div>
      </div>
    </div>
  </div>`;
}

function flatVideos(blocks) {
  const out = [];
  (blocks || []).forEach((b) => (b.type === 'row' ? out.push(...b.items.filter((x) => x.type === 'video')) : b.type === 'video' && out.push(b)));
  return out;
}

function blocksEditor(path, slug) {
  const arr = getPath(S.buf, path) || [];
  return `<div class="blocks" data-sort="${path}">${arr.map((b, i) => blockCard(b, `${path}.${i}`, path, i, arr.length, 0)).join('')}</div>
    <div class="addbar" style="margin-top:12px"><span>Aggiungi</span>
      <button class="btn btn--sm" data-act="add" data-kind="video" data-list="${path}">${ic('video')} Video</button>
      <button class="btn btn--sm" data-act="add" data-kind="image" data-list="${path}" data-slug="${esc(slug)}">${ic('image')} Foto</button>
      <button class="btn btn--sm" data-act="add" data-kind="gallery" data-list="${path}" data-slug="${esc(slug)}">${ic('gallery')} Galleria</button>
      <button class="btn btn--sm" data-act="add" data-kind="text" data-list="${path}">${ic('text')} Testo</button>
    </div>`;
}

const TYPE = { video: ['Video', 'video'], image: ['Foto', 'image'], gallery: ['Galleria', 'gallery'], text: ['Testo', 'text'], row: ['Affiancati', 'row'], button: ['Pulsante', 'link'] };
function blockCard(b, p, list, i, n, depth) {
  const [label, icon] = TYPE[b.type] || ['Blocco', 'page'];
  const extra = b.type === 'video' ? (isVertical(b) ? ' · verticale' : ' · orizzontale') : b.type === 'gallery' ? ` · ${b.images.length} foto` : '';
  return `<div class="blk${depth ? ' blk--inner' : ''}" data-idx="${i}">
    <div class="blk__head">
      ${depth ? '' : `<span class="grip" title="Trascina">${ic('grip')}</span>`}
      <span class="blk__type">${ic(icon)} ${label}${extra}</span><span class="sp"></span>
      ${b.type === 'row' ? `<button class="btn btn--sm btn--ghost" data-act="split" data-list="${list}" data-i="${i}" title="Rendi indipendenti">${ic('split')} Separa</button>` : ''}
      <button class="icon-btn icon-btn--sm" data-act="mv" data-list="${list}" data-i="${i}" data-d="-1" title="${depth ? 'A sinistra' : 'Su'}"${i === 0 ? ' disabled' : ''}>${ic(depth ? 'left' : 'up')}</button>
      <button class="icon-btn icon-btn--sm" data-act="mv" data-list="${list}" data-i="${i}" data-d="1" title="${depth ? 'A destra' : 'Giù'}"${i === n - 1 ? ' disabled' : ''}>${ic(depth ? 'right' : 'down')}</button>
      <button class="icon-btn icon-btn--sm is-danger" data-act="del" data-list="${list}" data-i="${i}" title="Elimina">${ic('trash')}</button>
    </div>
    <div class="blk__body">${blockBody(b, p, depth)}</div>
  </div>`;
}

function blockBody(b, p, depth) {
  if (b.type === 'video') {
    const vert = isVertical(b);
    const proj = S.buf.projects[+p.split('.')[1]];
    const thumb = b.thumb ? imgUrl(b.thumb) : coverUrl(proj);
    return `<div class="vid${vert ? ' vid--v' : ''}">
      <div class="vid__thumb"><img src="${thumb}" alt="" loading="lazy">${b.thumb ? '' : '<span class="tag">Copertina del lavoro</span>'}</div>
      <div>
        <div class="field"><span class="lbl">Link</span><a class="vid__link" href="${esc(watchUrl(b))}" target="_blank" rel="noopener">${esc(watchUrl(b))}</a></div>
        <div class="field"><label>Didascalia (facoltativa)</label><input type="text" data-f="${p}.caption" value="${esc(b.caption || '')}" placeholder="Compare sotto il video"></div>
        <div class="vid__tools">
          <button class="btn btn--sm" data-act="vid-relink" data-p="${p}">${ic('link')} Cambia link</button>
          <button class="btn btn--sm" data-act="vid-orient" data-p="${p}">${ic('phone')} ${vert ? 'Rendi orizzontale' : 'Rendi verticale'}</button>
          <button class="btn btn--sm" data-act="upload" data-kind="thumb" data-p="${p}">${ic('upload')} Copertina</button>
          <button class="btn btn--sm" data-act="vid-auto" data-p="${p}" title="Prendi la copertina da ${b.provider === 'vimeo' ? 'Vimeo' : 'YouTube'}">${ic('wand')} Da ${b.provider === 'vimeo' ? 'Vimeo' : 'YouTube'}</button>
        </div>
      </div></div>`;
  }
  if (b.type === 'image')
    return `<div class="img-blk"><img src="${imgUrl(b.src, true)}" alt="" loading="lazy"><div style="margin-top:10px"><button class="btn btn--sm" data-act="upload" data-kind="image" data-p="${p}">${ic('upload')} Sostituisci foto</button></div></div>`;
  if (b.type === 'gallery')
    return `<div class="gal">${b.images
      .map(
        (im, j) => `<div class="gal__it"><img src="${imgUrl(im.src, true)}" alt="" loading="lazy"><div class="tools">
        <button class="icon-btn icon-btn--sm" data-act="mv" data-list="${p}.images" data-i="${j}" data-d="-1" title="Prima">${ic('left')}</button>
        <button class="icon-btn icon-btn--sm" data-act="mv" data-list="${p}.images" data-i="${j}" data-d="1" title="Dopo">${ic('right')}</button>
        <button class="icon-btn icon-btn--sm" data-act="del" data-list="${p}.images" data-i="${j}" data-quiet title="Togli">${ic('trash')}</button></div></div>`
      )
      .join('')}<button class="gal__add" data-act="upload" data-kind="gal-add" data-p="${p}"><span>${ic('plus')}Aggiungi foto</span></button></div>`;
  if (b.type === 'text') return richEditor(`${p}.html`, b.html);
  if (b.type === 'row')
    return `<div class="blk__row">${b.items.map((x, j) => blockCard(x, `${p}.items.${j}`, `${p}.items`, j, b.items.length, depth + 1)).join('')}</div>`;
  if (b.type === 'button')
    return `<div class="grid2"><div class="field"><label>Testo del pulsante</label><input type="text" data-f="${p}.label" value="${esc(b.label || '')}"></div><div class="field"><label>Porta a</label><input type="text" data-f="${p}.href" value="${esc(b.href || '')}"></div></div>`;
  return `<p class="c-muted">Blocco speciale: non si modifica da qui.</p>`;
}

/* ---------------------------------------------------------------- Vertical ADV */

function vaIndex(d = S.buf) { return d.projects.findIndex((p) => p.slug === 'vertical-adv'); }

function vVertical(tab) {
  tab = tab || 'reel';
  const vi = vaIndex();
  const tabs = [['reel', 'Reel'], ['loghi', 'Loghi'], ['testi', 'Testi']];
  let body = '';
  if (tab === 'reel') body = vReels(vi);
  else if (tab === 'loghi') body = vLoghi();
  else body = vTesti();
  return `<div class="page">
    <div class="head"><div><p class="kicker">Pagina Vertical ADV</p><h1>Vertical ADV</h1></div><span class="head__sp"></span>
      <a class="btn btn--ghost hide-mobile" href="${SITE}/vertical-adv/" target="_blank" rel="noopener">${ic('ext')} Vedi la pagina</a>${saveBar()}</div>
    ${noticeBar()}
    <div class="tabs" style="margin-bottom:22px">${tabs.map(([k, l]) => `<a href="#/vertical/${k}" class="${tab === k ? 'is-active' : ''}">${l}</a>`).join('')}</div>
    ${body}
  </div>`;
}

function vReels(vi) {
  if (vi < 0) return '<div class="empty"><p>La pagina Vertical ADV non c\'è.</p></div>';
  const p = S.buf.projects[vi];
  const reels = flatVideos(p.blocks);
  return `<p class="lead" style="margin:0 0 18px">I reel della pagina, nell'ordine in cui si vedono. I primi compaiono anche nel telefono animato in alto. Trascina le copertine per cambiare l'ordine.</p>
  <div class="reels" data-sort="reels">
    <button class="reel reel--add" data-act="reel-add"><span>${ic('plus')}<b>Aggiungi un reel</b><br><span class="c-muted">Incolla il link di YouTube o Vimeo</span></span></button>
    ${reels
      .map(
        (r, i) => `<div class="reel" data-idx="${i}">
      <div class="reel__img grip" title="Trascina per spostare"><img src="${r.thumb ? imgUrl(r.thumb) : coverUrl(p)}" alt="" loading="lazy"><span class="reel__n">${String(i + 1).padStart(2, '0')}</span></div>
      <div class="reel__body">
        <a class="vid__link" href="${esc(watchUrl(r))}" target="_blank" rel="noopener" title="${esc(r.title || r.caption || '')}">${esc(r.title || r.caption || (r.provider === 'vimeo' ? 'Vimeo · ' : 'YouTube · ') + r.id)}</a>
        <div class="reel__tools">
          <span><button class="icon-btn icon-btn--sm" data-act="reel-mv" data-i="${i}" data-d="-1" title="Prima"${i === 0 ? ' disabled' : ''}>${ic('left')}</button><button class="icon-btn icon-btn--sm" data-act="reel-mv" data-i="${i}" data-d="1" title="Dopo"${i === reels.length - 1 ? ' disabled' : ''}>${ic('right')}</button></span>
          <span><button class="icon-btn icon-btn--sm" data-act="reel-thumb" data-i="${i}" title="Carica una copertina">${ic('upload')}</button><button class="icon-btn icon-btn--sm" data-act="reel-auto" data-i="${i}" title="Copertina da ${r.provider === 'vimeo' ? 'Vimeo' : 'YouTube'}">${ic('wand')}</button><button class="icon-btn icon-btn--sm is-danger" data-act="reel-del" data-i="${i}" title="Togli">${ic('trash')}</button></span>
        </div>
      </div></div>`
      )
      .join('')}
  </div>`;
}
function setReels(reels) {
  const vi = vaIndex();
  const p = S.buf.projects[vi];
  const others = p.blocks.filter((b) => b.type !== 'video' && !(b.type === 'row' && b.items.every((x) => x.type === 'video')));
  p.blocks = [...reels, ...others];
  touchBuf();
  render();
}

function vLoghi() {
  const cl = S.buf.vertical.clients;
  return `<p class="lead" style="margin:0 0 18px">I loghi del carosello «${esc((S.buf.vertical.clientsTitle || {}).it || 'Collaborazioni')}», nell'ordine in cui scorrono. Con il cursore regoli la grandezza di ognuno, così sembrano tutti della stessa importanza.</p>
    <div class="marquee-prev" aria-label="Anteprima del carosello">${cl.map((c, i) => `<img src="${imgUrl('logos/' + c.file)}" data-logo-prev="${i}" style="height:${Math.round(46 * (c.scale || 1))}px" alt="${esc(c.name)}">`).join('')}</div>
    <div style="margin-bottom:14px"><button class="btn btn--primary" data-act="logo-add">${ic('plus')} Aggiungi un logo</button></div>
    <div class="logos" data-sort="vertical.clients">${cl
      .map(
        (c, i) => `<div class="logo-row" data-idx="${i}">
      <span class="grip" title="Trascina">${ic('grip')}</span>
      <div class="logo-box"><img src="${imgUrl('logos/' + c.file)}" alt=""></div>
      <div class="field" style="margin:0"><label>Nome</label><input type="text" data-f="vertical.clients.${i}.name" value="${esc(c.name)}"></div>
      <label class="size">Grandezza <input type="range" min="0.5" max="2.2" step="0.05" data-f="vertical.clients.${i}.scale" data-type="num" data-i="${i}" value="${c.scale || 1}"><b data-size-l="${i}">${Math.round((c.scale || 1) * 100)}%</b></label>
      <div class="acts">
        <button class="icon-btn icon-btn--sm" data-act="mv" data-list="vertical.clients" data-i="${i}" data-d="-1" title="Prima"${i === 0 ? ' disabled' : ''}>${ic('up')}</button>
        <button class="icon-btn icon-btn--sm" data-act="mv" data-list="vertical.clients" data-i="${i}" data-d="1" title="Dopo"${i === cl.length - 1 ? ' disabled' : ''}>${ic('down')}</button>
        <button class="icon-btn icon-btn--sm" data-act="logo-replace" data-i="${i}" title="Sostituisci il file">${ic('upload')}</button>
        <button class="icon-btn icon-btn--sm is-danger" data-act="del" data-list="vertical.clients" data-i="${i}" title="Togli">${ic('trash')}</button>
      </div></div>`
      )
      .join('')}</div>`;
}

function bi(path, label, multi = false) {
  const v = getPath(S.buf, path);
  if (v == null) return '';
  const inp = (sub, lang) =>
    multi
      ? `<textarea data-f="${path}${sub}" rows="3">${esc(lang ? v[lang] : v)}</textarea>`
      : `<input type="text" data-f="${path}${sub}" value="${esc(lang ? v[lang] : v)}">`;
  if (typeof v === 'string') return `<div class="field"><label>${esc(label)}</label>${inp('', '')}</div>`;
  return `<div class="bi"><div class="field"><label>${esc(label)} <span class="bi__flag">IT</span></label>${inp('.it', 'it')}</div><div class="field"><label>${esc(label)} <span class="bi__flag">EN</span></label>${inp('.en', 'en')}</div></div>`;
}
function vTesti() {
  const v = S.buf.vertical;
  const list = (key, title, itemLabel) => `<div class="group"><h3>${title}<span class="sp"></span><button class="btn btn--sm" data-act="vt-add" data-list="vertical.${key}">${ic('plus')} Aggiungi</button></h3>
    ${(v[key] || [])
      .map(
        (_, i) => `<div style="border-top:1px solid var(--line);padding-top:14px;margin-top:4px">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px"><span class="chip">${itemLabel} ${i + 1}</span><span style="flex:1"></span>
        <button class="icon-btn icon-btn--sm" data-act="mv" data-list="vertical.${key}" data-i="${i}" data-d="-1" title="Su">${ic('up')}</button><button class="icon-btn icon-btn--sm" data-act="mv" data-list="vertical.${key}" data-i="${i}" data-d="1" title="Giù">${ic('down')}</button><button class="icon-btn icon-btn--sm is-danger" data-act="del" data-list="vertical.${key}" data-i="${i}" title="Togli">${ic('trash')}</button></div>
        ${bi(`vertical.${key}.${i}.title`, 'Titolo')}${bi(`vertical.${key}.${i}.text`, 'Testo', true)}</div>`
      )
      .join('')}</div>`;
  return `<p class="lead" style="margin:0 0 18px">Tutti i testi della pagina, in italiano e in inglese (chi visita sceglie la lingua in alto).</p>
    <div class="group"><h3>Apertura</h3>${bi('vertical.label', 'Etichetta')}${bi('vertical.claim', 'Frase principale')}${bi('vertical.sub', 'Sottotitolo', true)}${bi('vertical.ctaPrimary', 'Pulsante principale')}${bi('vertical.ctaSecondary', 'Pulsante secondario')}</div>
    ${list('steps', 'Come funziona', 'Passo')}
    <div class="group"><h3>Titoli delle sezioni</h3>${bi('vertical.clientsTitle', 'Titolo dei loghi')}${bi('vertical.reelsTitle', 'Titolo dei reel')}</div>
    ${list('features', 'Punti di forza', 'Punto')}
    <div class="group"><h3>Chiusura</h3>${bi('vertical.cta.label', 'Etichetta')}${bi('vertical.cta.title', 'Titolo')}${bi('vertical.cta.text', 'Testo', true)}</div>`;
}

/* ---------------------------------------------------------------- pagine e personalizzazione */

function vPagine() {
  const d = S.buf;
  return `<div class="page page--narrow">
    <div class="head"><div><p class="kicker">Pagine</p><h1>About e contatti</h1></div><span class="head__sp"></span>${saveBar()}</div>
    ${noticeBar()}
    <div class="group"><h3>About<span class="sp"></span><a class="brk" href="${SITE}/about/" target="_blank" rel="noopener">Vedi</a></h3>
      <div class="field"><span class="lbl">Testo della pagina</span>${richEditor('about.html', d.about.html)}<div class="hint">Seleziona una parola e premi B per il grassetto (sul sito diventa color paglia), oppure il simbolo del link per collegarla a una pagina.</div></div>
      <div class="field"><label>Pulsante in fondo</label><input type="text" data-f="about.button" value="${esc(d.about.button)}"></div>
    </div>
    <div class="group"><h3>Contatti<span class="sp"></span><a class="brk" href="${SITE}/contact/" target="_blank" rel="noopener">Vedi</a></h3>
      <div class="field"><label>Frase grande</label><input type="text" data-f="contact.headline" value="${esc(d.contact.headline)}"><div class="hint">Compare anche in fondo a ogni pagina.</div></div>
      <div class="field"><label>Email (anche nel menu e in fondo alle pagine)</label><input type="email" data-f="site.email" value="${esc(d.site.email)}"></div>
    </div>
    <div class="group"><h3>Avviso cookie</h3>
      <div class="field"><label>Testo</label><textarea data-f="site.cookieText" rows="3">${esc(d.site.cookieText)}</textarea></div>
    </div>
  </div>`;
}

function vInfo() {
  const s = S.buf.site;
  const desc = s.description || '';
  return `<div class="page page--narrow">
    <div class="head"><div><p class="kicker">Personalizzazione</p><h1>Informazioni del sito</h1></div><span class="head__sp"></span>${saveBar()}</div>
    ${noticeBar()}
    <div class="group"><h3>Chi sei</h3>
      <div class="grid2"><div class="field"><label>Nome</label><input type="text" data-f="site.name" value="${esc(s.name)}"></div>
      <div class="field"><label>Qualifica breve</label><input type="text" data-f="site.tagline" value="${esc(s.tagline)}" placeholder="Director & DoP"></div></div>
      <div class="grid2"><div class="field"><label>Ruoli (uno per riga)</label><textarea data-f="site.roles" data-type="lines" rows="3">${esc((s.roles || []).join('\n'))}</textarea></div>
      <div class="field"><label>Dove sei</label><input type="text" data-f="site.location" value="${esc(s.location)}"><div class="hint">Compare nella pagina About.</div></div></div>
    </div>
    <div class="group"><h3>Social<span class="sp"></span><button class="btn btn--sm" data-act="soc-add">${ic('plus')} Aggiungi</button></h3>
      ${(s.socials || [])
        .map(
          (x, i) => `<div class="soc"><input class="input" type="text" data-f="site.socials.${i}.label" value="${esc(x.label)}" placeholder="Nome (es. LinkedIn)"><input class="input" type="url" data-f="site.socials.${i}.url" value="${esc(x.url)}" placeholder="https://…">
        <span style="display:flex"><button class="icon-btn icon-btn--sm" data-act="mv" data-list="site.socials" data-i="${i}" data-d="-1" title="Su">${ic('up')}</button><button class="icon-btn icon-btn--sm" data-act="mv" data-list="site.socials" data-i="${i}" data-d="1" title="Giù">${ic('down')}</button><button class="icon-btn icon-btn--sm is-danger" data-act="del" data-list="site.socials" data-i="${i}" title="Togli">${ic('trash')}</button></span></div>`
        )
        .join('')}
      <div class="hint" style="margin:0 0 16px;color:var(--faint);font-size:12.5px">Vimeo, Instagram, X e LinkedIn hanno anche l'icona in alto nel sito (se il nome è scritto così). Tutti i social compaiono nel menu, in fondo alle pagine, in About e in Contatti.</div>
    </div>
    <div class="group"><h3>Pulsante Vertical ADV in home</h3>
      <div class="grid2"><div class="field"><label>Scritta piccola</label><input type="text" data-f="site.service.label" value="${esc((s.service || {}).label)}"></div>
      <div class="field"><label>Scritta grande</label><input type="text" data-f="site.service.text" value="${esc((s.service || {}).text)}"></div></div>
    </div>
    <div class="group"><h3>Google e condivisioni</h3>
      <div class="field"><label>Titolo del sito</label><input type="text" data-f="site.title" value="${esc(s.title)}"><div class="hint">È il nome che compare nella scheda del browser e su Google.</div></div>
      <div class="field"><label>Descrizione breve</label><textarea data-f="site.description" rows="3" data-count data-max="160">${esc(desc)}</textarea><span class="count">${desc.length}/160</span><div class="hint">Il testo sotto il titolo nei risultati di Google. Ideale sotto i 160 caratteri.</div></div>
      <div class="field"><label>Descrizione lunga</label><textarea data-f="site.descriptionLong" rows="4">${esc(s.descriptionLong)}</textarea></div>
      <div class="field"><label>Parole chiave</label><textarea data-f="site.keywords" rows="3">${esc(s.keywords)}</textarea><div class="hint">Separate da virgole.</div></div>
    </div>
  </div>`;
}

/* ---------------------------------------------------------------- cronologia e impostazioni */

function vCronologia() {
  setTimeout(loadHistory, 0);
  return `<div class="page page--narrow">
    <div class="head"><div><p class="kicker">Cronologia</p><h1>Versioni del sito</h1></div></div>
    ${noticeBar()}
    <p class="lead" style="margin:0 0 18px">Ogni pubblicazione salva una versione. Se qualcosa non ti piace puoi tornare a una versione precedente: la carico come modifica e poi decidi tu se pubblicarla. Le foto e i video caricati non vengono mai cancellati.</p>
    <ul class="hist" id="hist"><li><span>Carico…</span></li></ul>
  </div>`;
}
async function loadHistory() {
  const box = $('#hist');
  try {
    const list = await gh(`/repos/${REPO}/commits?path=content/site.json&sha=${BRANCH}&per_page=25`);
    if (!box.isConnected) return;
    box.innerHTML = list
      .map(
        (c, i) => `<li><div><b>${esc(c.commit.message.split('\n')[0].slice(0, 110))}</b><span>${esc(fmtDate(c.commit.author.date))} · ${esc(/studio/i.test(c.commit.message) ? 'dallo Studio' : 'da Claude')}</span></div>
        ${i === 0 ? '<span class="chip chip--hi">Online adesso</span>' : `<button class="btn btn--sm" data-act="restore" data-sha="${c.sha}" data-date="${esc(fmtDate(c.commit.author.date))}">${ic('history')} Ripristina</button>`}</li>`
      )
      .join('');
  } catch (e) {
    box.innerHTML = `<li><span>${esc(friendly(e))}</span></li>`;
  }
}

function vImpostazioni() {
  const u = S.user;
  return `<div class="page page--narrow">
    <div class="head"><div><p class="kicker">Impostazioni</p><h1>Impostazioni</h1></div></div>
    <div class="cards">
      <section class="card">
        <h2>Account collegato</h2>
        <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px"><span class="avatar" style="width:48px;height:48px">${u && u.avatar_url ? `<img src="${esc(u.avatar_url)}" alt="">` : ''}</span>
          <div><b style="color:var(--text)">${esc((u && (u.name || u.login)) || 'GitHub')}</b><br><span class="c-muted">Sito: ${esc(REPO)}</span></div></div>
        <p>La chiave di accesso è salvata solo su questo dispositivo, cifrata. Scollegalo se non è un dispositivo tuo.</p>
        <div class="card__foot"><button class="btn btn--danger btn--sm" data-act="logout">${ic('logout')} Scollega questo dispositivo</button></div>
      </section>
      <section class="card">
        <h2>Sicurezza</h2>
        <p>La chiave di accesso è salvata solo su questo dispositivo, cifrata con il tuo codice dello Studio. Lo Studio si blocca da solo dopo ${IDLE_MIN} minuti che non lo usi.</p>
        <p>Se perdi un dispositivo o temi che qualcuno abbia la chiave, <b>revocala su GitHub</b>: smette subito di funzionare ovunque. Poi ne crei una nuova.</p>
        <div class="card__foot"><button class="btn btn--sm" data-act="lock">Blocca ora</button><button class="btn btn--sm" data-act="change-pin">Cambia codice</button>
          <a class="btn btn--sm btn--danger" href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">${ic('ext')} Revoca la chiave su GitHub</a></div>
      </section>
      <section class="card">
        <h2>Collega un altro dispositivo</h2>
        <p>Per usare lo Studio anche da iPhone, iPad o un altro computer senza creare una chiave nuova: mostro un QR code e un codice di collegamento, validi 10 minuti.</p>
        <div class="card__foot"><button class="btn btn--primary btn--sm" data-act="link-device">${ic('phone')} Collega un altro dispositivo</button></div>
      </section>
      <section class="card">
        <h2>Modifiche non pubblicate</h2>
        <p>${isDirty() ? `Ci sono ${Math.max(1, S.changes.length)} modifiche salvate in questo browser e non ancora online.` : 'Non ci sono modifiche in sospeso.'}</p>
        <div class="card__foot"><button class="btn btn--sm" data-act="discard"${isDirty() ? '' : ' disabled'}>Scarta tutte le modifiche</button></div>
      </section>
      <section class="card">
        <h2>Usalo come un'app</h2>
        <p>Su Mac: apri questa pagina in Safari e scegli <b>File → Aggiungi al Dock</b>. Su iPhone: <b>Condividi → Aggiungi alla schermata Home</b>. Su Chrome: menu ⋮ → <b>Trasmetti, salva e condividi → Installa pagina come app</b>.</p>
      </section>
    </div>
  </div>`;
}

/* ---------------------------------------------------------------- dopo il disegno: trascinamento */

function afterRender() {
  $$('[data-sort]').forEach((c) => !c.hasAttribute('data-nosort') && makeSortable(c));
}
function onGrip(e) {
  const g = e.target.closest('.grip');
  if (!g) return;
  const item = g.closest('[data-idx]');
  if (!item) return;
  item.draggable = true;
  const off = () => { item.draggable = false; document.removeEventListener('pointerup', off); };
  document.addEventListener('pointerup', off);
}
function makeSortable(box) {
  let from = null;
  const items = () => [...box.children].filter((x) => x.dataset.idx != null);
  box.addEventListener('dragstart', (e) => {
    const it = e.target.closest('[data-idx]');
    if (!it || it.parentElement !== box) return;
    from = +it.dataset.idx;
    it.classList.add('is-drag');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(from));
  });
  box.addEventListener('dragover', (e) => {
    if (from == null) return;
    e.preventDefault();
    const it = e.target.closest('[data-idx]');
    items().forEach((x) => x.classList.toggle('is-over', x === it && +x.dataset.idx !== from));
  });
  box.addEventListener('drop', (e) => {
    if (from == null) return;
    e.preventDefault();
    const it = e.target.closest('[data-idx]');
    const to = it ? +it.dataset.idx : null;
    const f = from;
    from = null;
    if (to != null && to !== f) sortMove(box.dataset.sort, f, to);
  });
  box.addEventListener('dragend', () => {
    from = null;
    items().forEach((x) => { x.classList.remove('is-drag', 'is-over'); x.draggable = false; });
  });
}
function sortMove(key, from, to) {
  if (key === 'projects') {
    const p = S.data.projects[from];
    move(S.data.projects, from, to);
    addChange(`Ordine dei lavori: ${p.title}`);
    persist();
    return render();
  }
  if (key === 'reels') {
    const r = flatVideos(S.buf.projects[vaIndex()].blocks);
    move(r, from, to);
    return setReels(r);
  }
  move(getPath(S.buf, key), from, to);
  touchBuf();
  render();
}

/* ---------------------------------------------------------------- eventi */

function onInput(e) {
  const t = e.target;
  if (t.dataset.f && S.buf) {
    let v = t.value;
    if (t.dataset.type === 'num') v = Number(v);
    else if (t.dataset.type === 'lines') v = v.split('\n').map((s) => s.trim()).filter(Boolean);
    setPath(S.buf, t.dataset.f, v);
    touchBuf();
    if (t.hasAttribute('data-count')) {
      const c = t.parentElement.querySelector('.count');
      if (c) c.textContent = `${t.value.length}/${t.dataset.max || t.maxLength}`;
    }
    if (t.type === 'range' && t.dataset.i != null) {
      const prev = $(`[data-logo-prev="${t.dataset.i}"]`);
      if (prev) prev.style.height = Math.round(46 * v) + 'px';
      const l = $(`[data-size-l="${t.dataset.i}"]`);
      if (l) l.textContent = Math.round(v * 100) + '%';
    }
  }
  if (t.matches && t.matches('[data-rich]') && S.buf) {
    setPath(S.buf, t.dataset.rich, clean(t.innerHTML));
    touchBuf();
  }
}

function onChange(e) {
  const t = e.target;
  const cats = t.closest('[data-cats]');
  if (cats && S.buf) {
    const on = $$('input:checked', cats).map((i) => i.value);
    setPath(S.buf, cats.dataset.cats + '.category', on.length === 0 ? undefined : on.length === 1 ? on[0] : on);
    touchBuf();
  }
  const vis = t.closest('[data-vis]');
  if (vis && S.buf) {
    setPath(S.buf, vis.dataset.vis + '.listed', t.value === 'off' ? false : undefined);
    touchBuf();
  }
}

async function onClick(e) {
  const cmd = e.target.closest('[data-cmd]');
  if (cmd) {
    e.preventDefault();
    const ed = cmd.closest('.rich').querySelector('[data-rich]');
    ed.focus();
    document.execCommand('defaultParagraphSeparator', false, 'p');
    if (cmd.dataset.cmd === 'link') {
      const sel = window.getSelection();
      const range = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
      if (!range || range.collapsed) return toast('Prima seleziona le parole da collegare.');
      const url = window.prompt('Incolla il link (es. https://… oppure ../contact/)', 'https://');
      ed.focus();
      sel.removeAllRanges();
      sel.addRange(range);
      if (url && url.trim() !== 'https://') document.execCommand('createLink', false, url.trim());
    } else document.execCommand(cmd.dataset.cmd, false, null);
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const a = e.target.closest('[data-act]');
  if (!a || a.disabled) return;
  const act = a.dataset.act;
  const ds = a.dataset;
  const i = ds.i != null ? +ds.i : null;

  switch (act) {
    case 'menu': return document.body.classList.toggle('menu-open');
    case 'search': { const s = $('.search'); s.classList.toggle('is-open'); if (s.classList.contains('is-open')) s.querySelector('input').focus(); return; }
    case 'go': location.hash = ds.to; return;
    case 'clear-search': S.query = ''; $('.search input').value = ''; return render();
    case 'publish': return publish();
    case 'discard': return discardAll();
    case 'redeploy': return redeploy(a);
    case 'logout': return logout();
    case 'link-device': return linkDevice();
    case 'lock': return lockNow();
    case 'change-pin': return changePin();
    case 'new-project': return newProject();
    case 'buf-save': return saveBuf(describeBuf());
    case 'buf-undo': S.buf = clone(S.data); S.bufDirty = false; return render();

    /* lista lavori: le modifiche valgono subito (come la visibilità su YouTube Studio) */
    case 'p-vis': {
      const p = S.data.projects[i];
      if (p.listed === false) delete p.listed; else p.listed = false;
      addChange(`${p.listed === false ? 'Nascosto' : 'Rimesso in home'}: ${p.title}`);
      persist();
      toast(p.listed === false ? `«${p.title}» non comparirà in home.` : `«${p.title}» tornerà in home.`);
      return render();
    }
    case 'p-del': case 'p-del-edit': {
      const idx = act === 'p-del' ? i : S.data.projects.findIndex((p) => p.slug === ds.slug);
      const p = S.data.projects[idx];
      if (!(await confirmBox('Eliminare questo lavoro?', `«${esc(p.title)}» sparirà dal sito, pagina compresa. Se cambi idea puoi recuperarlo dalla Cronologia.`, { ok: 'Elimina', danger: true }))) return;
      S.data.projects.splice(idx, 1);
      addChange(`Eliminato: ${p.title}`);
      persist();
      if (act === 'p-del-edit') { S.bufDirty = false; location.hash = '#/contenuti'; }
      else render();
      return toast(`«${p.title}» eliminato.`);
    }
    case 'mv': {
      if (ds.list === 'projects') {
        const p = S.data.projects[i];
        move(S.data.projects, i, i + +ds.d);
        addChange(`Ordine dei lavori: ${p.title}`);
        persist();
        return render();
      }
      move(getPath(S.buf, ds.list), i, i + +ds.d);
      touchBuf();
      return render();
    }
    case 'del': {
      const arr = getPath(S.buf, ds.list);
      if (!('quiet' in ds) && !(await confirmBox('Togliere questo elemento?', 'Lo tolgo da questa pagina (puoi sempre premere «Annulla modifiche» prima di salvare).', { ok: 'Togli', danger: true }))) return;
      arr.splice(i, 1);
      touchBuf();
      return render();
    }
    case 'split': {
      const arr = getPath(S.buf, ds.list);
      arr.splice(i, 1, ...arr[i].items);
      touchBuf();
      return render();
    }
    case 'add': return addBlock(ds);
    case 'upload': return upload(ds);
    case 'hover-del': delete getPath(S.buf, ds.p).coverHover; touchBuf(); return render();
    case 'cover-from-video': {
      const p = getPath(S.buf, ds.p);
      const v = flatVideos(p.blocks)[0];
      return busy('Prendo la copertina dal video…', async () => {
        const im = await providerImage(v);
        p.cover = (await saveImage(`covers/${p.slug}-${rand()}`, im, { ratio: 16 / 9, maxW: 1600 })).ref.replace(/^covers\//, '');
        touchBuf(); render();
      });
    }
    case 'vid-relink': {
      const b = getPath(S.buf, ds.p);
      const r = await askForm({ title: 'Cambia il link del video', fields: [{ name: 'url', label: 'Nuovo link (YouTube o Vimeo)', value: watchUrl(b), required: true }], ok: 'Cambia', check: (o) => (parseVideo(o.url) ? '' : 'Il link non sembra di YouTube o Vimeo.') });
      if (!r) return;
      return busy('Leggo il video…', async () => {
        const nv = await videoFromLink(r.url, isVertical(b));
        ['provider', 'id', 'hash', 'width', 'height', 'title', 'duration', 'thumb', 'uploadDate'].forEach((k) => delete b[k]);
        Object.assign(b, nv);
        try { await autoThumb(b); } catch {}
        touchBuf(); render();
      });
    }
    case 'vid-orient': {
      const b = getPath(S.buf, ds.p);
      const vert = isVertical(b);
      b.width = vert ? 1920 : 1080;
      b.height = vert ? 1080 : 1920;
      touchBuf();
      return render();
    }
    case 'vid-auto': {
      const b = getPath(S.buf, ds.p);
      return busy('Prendo la copertina…', async () => { await autoThumb(b); touchBuf(); render(); });
    }

    /* Vertical ADV */
    case 'reel-add': {
      const r = await askForm({
        title: 'Aggiungi un reel',
        fields: [
          { name: 'url', label: 'Link del reel (YouTube Shorts, YouTube o Vimeo)', required: true, placeholder: 'https://youtube.com/shorts/…' },
          { name: 'pos', label: 'Posizione', type: 'radios', value: 'top', options: [['top', 'In cima', 'Il primo della pagina'], ['bottom', 'In fondo', 'Dopo tutti gli altri']] },
          { name: 'cover', label: 'Copertina (facoltativa)', type: 'file', hint: 'Se non la carichi la prendo da YouTube/Vimeo. Verticale 9:16.' },
        ],
        ok: 'Aggiungi',
        check: (o) => (parseVideo(o.url) ? '' : 'Il link non sembra di YouTube o Vimeo.'),
      });
      if (!r) return;
      return busy('Aggiungo il reel…', async () => {
        const v = await videoFromLink(r.url, true);
        if (r.cover) v.thumb = (await saveImage(`video/${v.id}-${rand()}`, r.cover, { ratio: 9 / 16, maxW: 720, single: true })).ref;
        else { try { await autoThumb(v); } catch (err) { toast(err.message, { err: true, ms: 7000 }); } }
        const reels = flatVideos(S.buf.projects[vaIndex()].blocks);
        if (r.pos === 'top') reels.unshift(v); else reels.push(v);
        setReels(reels);
      });
    }
    case 'reel-mv': {
      const reels = flatVideos(S.buf.projects[vaIndex()].blocks);
      move(reels, i, i + +ds.d);
      return setReels(reels);
    }
    case 'reel-del': {
      if (!(await confirmBox('Togliere questo reel?', 'Lo tolgo dalla pagina Vertical ADV (il video resta su YouTube/Vimeo).', { ok: 'Togli', danger: true }))) return;
      const reels = flatVideos(S.buf.projects[vaIndex()].blocks);
      reels.splice(i, 1);
      return setReels(reels);
    }
    case 'reel-thumb': case 'reel-auto': {
      const reels = flatVideos(S.buf.projects[vaIndex()].blocks);
      const v = reels[i];
      if (act === 'reel-auto') return busy('Prendo la copertina…', async () => { await autoThumb(v); setReels(reels); });
      const [f] = await pickFiles();
      if (!f) return;
      return busy('Preparo la copertina…', async () => {
        v.thumb = (await saveImage(`video/${v.id}-${rand()}`, f, { ratio: 9 / 16, maxW: 720, single: true })).ref;
        setReels(reels);
      });
    }
    case 'logo-add': case 'logo-replace': {
      const cl = S.buf.vertical.clients;
      const old = act === 'logo-replace' ? cl[i] : null;
      const r = await askForm({
        title: old ? `Sostituisci il logo di ${old.name}` : 'Aggiungi un logo',
        intro: 'Meglio un PNG con lo sfondo trasparente. Se ha uno sfondo pieno provo a toglierlo io.',
        fields: [
          ...(old ? [] : [{ name: 'name', label: 'Nome del cliente (obbligatorio)', required: true }]),
          { name: 'file', label: 'File del logo', type: 'file' },
          { name: 'white', label: 'Rendilo bianco come gli altri loghi', type: 'check', value: true },
          ...(old ? [] : [{ name: 'pos', label: 'Posizione', type: 'radios', value: 'top', options: [['top', 'In cima', 'Il primo del carosello'], ['bottom', 'In fondo', 'Dopo tutti gli altri']] }]),
        ],
        ok: old ? 'Sostituisci' : 'Aggiungi',
        check: (o) => (o.file ? '' : 'Scegli il file del logo.'),
      });
      if (!r) return;
      return busy('Preparo il logo…', async () => {
        const blob = await makeLogo(r.file, r.white);
        const name = old ? old.name : r.name;
        const file = `${slugify(name) || 'logo'}-${rand()}.png`;
        addPending('logos/' + file, blob);
        if (old) old.file = file;
        else {
          const c = { name, file, scale: 1.2 };
          if (r.pos === 'top') cl.unshift(c); else cl.push(c);
        }
        touchBuf(); render();
      });
    }
    case 'vt-add': {
      const arr = getPath(S.buf, ds.list);
      arr.push({ title: { en: '', it: '' }, text: { en: '', it: '' } });
      touchBuf();
      return render();
    }
    case 'soc-add': {
      S.buf.site.socials.push({ label: '', url: '' });
      touchBuf();
      render();
      const ins = $$('.soc input[data-f$=".label"]');
      ins.length && ins[ins.length - 1].focus();
      return;
    }
    case 'restore': {
      if (!(await confirmBox('Ripristinare questa versione?', `Carico la versione del ${esc(ds.date)} come modifica non pubblicata. Potrai controllarla e poi premere «Pubblica» (o scartarla).`, { ok: 'Ripristina' }))) return;
      return busy('Carico la versione…', async () => {
        const f = await gh(`/repos/${REPO}/contents/content/site.json?ref=${ds.sha}`);
        S.data = JSON.parse(b64dec(f.content));
        addChange(`Ripristinata la versione del ${ds.date}`);
        persist();
        location.hash = '#/dashboard';
        render();
        toast('Versione caricata. Premi «Pubblica» per rimetterla online.');
      });
    }
  }
}

function describeBuf() {
  const r = parseHash();
  if (r.name === 'lavoro') {
    const p = S.buf.projects.find((x) => x.slug === r.arg);
    return `Modificato: ${p ? p.title : r.arg}`;
  }
  return { vertical: 'Pagina Vertical ADV', pagine: 'Pagine About e Contatti', info: 'Informazioni del sito' }[r.name] || 'Modifiche';
}

async function addBlock(ds) {
  const arr = getPath(S.buf, ds.list);
  const slug = ds.slug || 'foto';
  if (ds.kind === 'text') { arr.push({ type: 'text', html: '<p>Scrivi qui…</p>' }); touchBuf(); return render(); }
  if (ds.kind === 'video') {
    const r = await askForm({
      title: 'Aggiungi un video',
      fields: [
        { name: 'url', label: 'Link del video (YouTube o Vimeo)', required: true },
        { name: 'orient', label: 'Formato', type: 'radios', value: 'auto', options: [['auto', 'Capiscilo da solo', 'Gli Shorts e i video verticali di Vimeo diventano verticali'], ['h', 'Orizzontale', '16:9'], ['v', 'Verticale', '9:16, per i reel']] },
      ],
      ok: 'Aggiungi',
      check: (o) => (parseVideo(o.url) ? '' : 'Il link non sembra di YouTube o Vimeo.'),
    });
    if (!r) return;
    return busy('Leggo il video…', async () => {
      const v = await videoFromLink(r.url, r.orient === 'auto' ? null : r.orient === 'v');
      try { await autoThumb(v); } catch {}
      arr.push(v);
      touchBuf(); render();
    });
  }
  const files = await pickFiles(ds.kind === 'gallery');
  if (!files.length) return;
  return busy(files.length > 1 ? `Preparo ${files.length} foto…` : 'Preparo la foto…', async () => {
    const ims = [];
    for (const f of files) {
      const r = await saveImage(`${slug}/${rand()}`, f, { maxW: 1920 });
      ims.push({ src: r.ref, width: r.width, height: r.height });
    }
    if (ds.kind === 'image') arr.push({ type: 'image', ...ims[0] });
    else arr.push({ type: 'gallery', images: ims });
    touchBuf(); render();
  });
}

async function upload(ds) {
  const multi = ds.kind === 'gal-add';
  const files = await pickFiles(multi);
  if (!files.length) return;
  const target = getPath(S.buf, ds.p);
  return busy('Preparo l\'immagine…', async () => {
    if (ds.kind === 'cover' || ds.kind === 'hover') {
      const r = await saveImage(`covers/${target.slug}-${rand()}`, files[0], { ratio: 16 / 9, maxW: 1600 });
      target[ds.kind === 'cover' ? 'cover' : 'coverHover'] = r.ref.replace(/^covers\//, '');
    } else if (ds.kind === 'thumb') {
      const vert = isVertical(target);
      target.thumb = (await saveImage(`video/${target.id}-${rand()}`, files[0], vert ? { ratio: 9 / 16, maxW: 720, single: true } : { ratio: 16 / 9, maxW: 1280, single: true })).ref;
    } else if (ds.kind === 'image') {
      const slug = S.buf.projects[+ds.p.split('.')[1]].slug;
      const r = await saveImage(`${slug}/${rand()}`, files[0], { maxW: 1920 });
      Object.assign(target, { src: r.ref, width: r.width, height: r.height });
    } else if (ds.kind === 'gal-add') {
      const slug = S.buf.projects[+ds.p.split('.')[1]].slug;
      for (const f of files) {
        const r = await saveImage(`${slug}/${rand()}`, f, { maxW: 1920 });
        target.images.push({ src: r.ref, width: r.width, height: r.height });
      }
    }
    touchBuf();
    render();
  });
}

async function discardAll() {
  if (!(await confirmBox('Scartare tutte le modifiche?', 'Torno alla versione che è online adesso. Le modifiche non pubblicate andranno perse.', { ok: 'Scarta', danger: true }))) return;
  return busy('Ricarico la versione online…', async () => {
    const m = await loadMain();
    S.data = m.data;
    S.baseSha = m.sha;
    S.baseCompact = JSON.stringify(m.data);
    S.changes = [];
    S.pending.clear();
    S.buf = S.bufRoute ? clone(S.data) : null;
    S.bufDirty = false;
    persist();
    render();
    toast('Modifiche scartate.');
  });
}

function logout() {
  confirmBox('Scollegare questo dispositivo?', 'La chiave di accesso viene tolta da questo dispositivo. Le modifiche non pubblicate restano salvate qui.', { ok: 'Scollega', danger: true }).then((ok) => {
    if (!ok) return;
    wipeDevice();
    location.hash = '';
    location.reload();
  });
}

function loadQr() {
  if (window.qrcode) return Promise.resolve();
  return new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'qrcode.js?v=1';
    sc.onload = res;
    sc.onerror = () => rej(new Error('Non riesco a creare il QR code. Usa «Copia il link».'));
    document.head.appendChild(sc);
  });
}
async function linkDevice() {
  const code = linkCode();
  const exp = Date.now() + 10 * 60000;
  const t = toast('Preparo il QR code…', { ms: 0 });
  let link, svg = '';
  try {
    link = `${SITE}/studio/#connect=${await seal(normCode(code), { t: S.token, exp })}`;
    await loadQr();
    const q = window.qrcode(0, 'L');
    q.addData(link);
    q.make();
    svg = q.createSvgTag({ cellSize: 6, margin: 3, scalable: true });
  } catch (e) { svg = `<p>${esc(e.message)}</p>`; }
  t.remove();
  const { el, close } = modal({
    title: 'Collega un altro dispositivo',
    body: `<p>1. Sull'iPhone apri la <b>Fotocamera</b>, inquadra il QR code e tocca il link.<br>2. Quando lo chiede, scrivi questo <b>codice di collegamento</b>:</p>
      <div class="qr">${svg}</div>
      <div class="linkcode">${esc(code)}</div>
      <p class="c-muted" style="text-align:center" data-left>Valido per 10 minuti</p>
      <p style="font-size:13px">Il QR code da solo non basta: la chiave dentro è cifrata e serve anche il codice di collegamento, che vale 10 minuti. Non mostrarli insieme a nessuno.</p>`,
    foot: `<button class="brk" data-copy>Copia il link</button><button class="btn btn--primary" data-close>Fatto</button>`,
  });
  const left = el.querySelector('[data-left]');
  const timer = setInterval(() => {
    const s = Math.round((exp - Date.now()) / 1000);
    if (!el.isConnected) return clearInterval(timer);
    if (s <= 0) { clearInterval(timer); close(); toast('Il QR code è scaduto. Se ti serve ancora, generane uno nuovo.'); return; }
    left.textContent = `Valido ancora per ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }, 1000);
  el.querySelector('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(link); toast('Link copiato. Incollalo in Safari sull\'altro dispositivo e scrivi il codice di collegamento.'); }
    catch { toast('Non riesco a copiare il link.', { err: true }); }
  };
}

async function changePin() {
  const r = await askForm({
    title: 'Cambia il codice dello Studio',
    fields: [
      { name: 'old', label: 'Codice attuale', required: true },
      { name: 'a', label: 'Nuovo codice (almeno 8 caratteri)', required: true },
      { name: 'b', label: 'Ripeti il nuovo codice', required: true },
    ],
    ok: 'Cambia',
    check: async (o) => {
      try { await unseal(o.old, store.get(VAULT_KEY)); } catch { return 'Il codice attuale non è giusto.'; }
      if (o.a.length < 8) return 'Il nuovo codice deve avere almeno 8 caratteri.';
      if (o.a !== o.b) return 'I due nuovi codici non sono uguali.';
      return '';
    },
  });
  if (!r) return;
  store.set(VAULT_KEY, await seal(r.a, { t: S.token }));
  toast('Codice cambiato.');
}

async function redeploy(btn) {
  btn.disabled = true;
  try {
    await gh(`/repos/${REPO}/actions/workflows/deploy.yml/dispatches`, { method: 'POST', body: { ref: BRANCH } });
    toast('Pubblicazione riavviata: ci vuole circa un minuto.');
    setTimeout(loadDeployStatus, 4000);
  } catch (e) {
    btn.disabled = false;
    toast(friendly(e), { err: true, ms: 8000 });
  }
}

/* ---------------------------------------------------------------- pubblica */

function validate(d) {
  const errs = [];
  const seen = new Set();
  d.projects.forEach((p, n) => {
    const name = p.title || `lavoro n. ${n + 1}`;
    if (!p.title) errs.push(`Un lavoro non ha il titolo (n. ${n + 1} della lista).`);
    if (!p.cover) errs.push(`«${name}» non ha la copertina.`);
    if (p.slug && seen.has(p.slug)) errs.push(`Due lavori hanno lo stesso indirizzo (${p.slug}).`);
    seen.add(p.slug);
    flatVideos(p.blocks).forEach((v) => { if (!v.id && !v.src) errs.push(`In «${name}» c'è un video senza link.`); });
  });
  (d.site.socials || []).forEach((s) => { if (!s.label || !/^https?:\/\//.test(s.url)) errs.push(`Un social non ha il nome o il link (deve iniziare con https://).`); });
  ((d.vertical && d.vertical.clients) || []).forEach((c) => { if (!c.name) errs.push('Un logo non ha il nome.'); });
  return [...new Set(errs)];
}
function usedPending() {
  const json = JSON.stringify(S.data);
  return [...S.pending.keys()].filter((p) => json.includes(p.split('/').pop().replace(/(-800)?\.(webp|jpg|png)$/, '')));
}

async function publish() {
  if (S.publishing) return;
  if (S.bufDirty) {
    if (!(await confirmBox('Salvo prima questa pagina?', 'In questa pagina ci sono modifiche non salvate. Le salvo e poi pubblico tutto?', { ok: 'Salva e pubblica' }))) return;
    saveBuf(describeBuf());
  }
  if (!isDirty()) return toast('Non ci sono modifiche da pubblicare.');
  const errs = validate(S.data);
  if (errs.length) {
    modal({ title: 'Prima di pubblicare', body: `<p>Sistema queste cose, poi riprova:</p><ul class="changes">${errs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`, foot: '<button class="btn btn--primary" data-close>Ok</button>' });
    return;
  }
  const files = usedPending();
  const changes = S.changes.length ? S.changes : ['Modifiche al sito'];
  const { el, close } = modal({
    title: 'Pubblica sul sito',
    body: `<p>Queste modifiche andranno online su lorenzomangini.com:</p><ul class="changes">${changes.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      ${files.length ? `<p>${files.length === 1 ? 'Viene caricata 1 immagine nuova.' : `Vengono caricate ${files.length} immagini nuove.`}</p>` : ''}
      <ol class="steps" hidden>
        <li data-s="send"><i></i> Invio le modifiche</li>
        <li data-s="build"><i></i> GitHub ricostruisce il sito (circa un minuto)</li>
        <li data-s="live"><i></i> Online</li>
      </ol><div class="err-box" hidden></div>`,
    foot: `<button class="brk" data-close>Annulla</button><button class="btn btn--primary" data-go>${ic('rocket')} Pubblica adesso</button>`,
  });
  el.querySelector('[data-go]').onclick = () => runPublish(el, close, files, changes);
}

async function runPublish(el, close, files, changes) {
  S.publishing = true;
  const steps = el.querySelector('.steps');
  const errBox = el.querySelector('.err-box');
  const foot = el.querySelector('.modal__foot');
  steps.hidden = false;
  errBox.hidden = true;
  foot.innerHTML = '<span class="c-muted">Non chiudere questa pagina…</span>';
  const step = (k, st) => { const li = steps.querySelector(`[data-s="${k}"]`); li.className = st ? 'is-' + st : ''; };
  const fail = (msg, retry) => {
    S.publishing = false;
    errBox.textContent = msg;
    errBox.hidden = false;
    foot.innerHTML = `<button class="brk" data-close>Chiudi</button>${retry ? `<button class="btn btn--primary" data-retry>Riprova</button>` : ''}`;
    const r = foot.querySelector('[data-retry]');
    if (r) r.onclick = retry;
  };
  step('send', 'run');
  let commitSha;
  try {
    const R = `/repos/${REPO}`;
    const ref = await gh(`${R}/git/ref/heads/${BRANCH}`);
    const head = ref.object.sha;
    const cur = await gh(`${R}/contents/content/site.json?ref=${head}`);
    if (cur.sha !== S.baseSha) {
      const go = await confirmBox(
        'Il sito è cambiato nel frattempo',
        'Mentre lavoravi, il sito è stato aggiornato da un\'altra parte (per esempio da Claude). Se pubblichi adesso, le tue modifiche sostituiscono quegli aggiornamenti.<br><br>In alternativa scarta le tue modifiche e rifalle sulla versione aggiornata.',
        { ok: 'Pubblica lo stesso', cancel: 'Non pubblicare' }
      );
      if (!go) { S.publishing = false; close(); return; }
    }
    const commit = await gh(`${R}/git/commits/${head}`);
    const tree = [];
    let n = 0;
    for (const p of files) {
      n++;
      steps.querySelector('[data-s="send"]').lastChild.textContent = ` Carico le immagini (${n} di ${files.length})`;
      const blob = await gh(`${R}/git/blobs`, { method: 'POST', body: { content: await blobToB64(S.pending.get(p).blob), encoding: 'base64' } });
      tree.push({ path: `docs/assets/img/${p}`, mode: '100644', type: 'blob', sha: blob.sha });
    }
    steps.querySelector('[data-s="send"]').lastChild.textContent = ' Invio le modifiche';
    tree.push({ path: 'content/site.json', mode: '100644', type: 'blob', content: JSON.stringify(S.data, null, 2) });
    const t = await gh(`${R}/git/trees`, { method: 'POST', body: { base_tree: commit.tree.sha, tree } });
    const msg = `Studio: ${changes.slice(0, 6).join('; ')}${changes.length > 6 ? ` e altre ${changes.length - 6}` : ''}`.slice(0, 300);
    const c = await gh(`${R}/git/commits`, { method: 'POST', body: { message: msg, tree: t.sha, parents: [head] } });
    await gh(`${R}/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha: c.sha } });
    commitSha = c.sha;
    // la bozza ora è la versione online
    const f = await gh(`${R}/contents/content/site.json?ref=${c.sha}`);
    S.baseSha = f.sha;
    S.baseCompact = JSON.stringify(S.data);
    S.changes = [];
    for (const [p, v] of S.pending) S.cache.set(p, v);
    S.pending.clear();
    persist();
    render();
  } catch (e) {
    step('send', 'err');
    return fail(friendly(e), () => runPublish(el, close, files, changes));
  }
  step('send', 'done');
  step('build', 'run');
  const ok = await watchDeploy(commitSha);
  S.publishing = false;
  if (ok) {
    step('build', 'done');
    step('live', 'done');
    foot.innerHTML = `<button class="brk" data-close>Chiudi</button><a class="btn btn--primary" href="${SITE}/?v=${Date.now().toString(36)}" target="_blank" rel="noopener">${ic('ext')} Apri il sito</a>`;
    toast('Il sito è aggiornato!', { ms: 6000 });
  } else {
    step('build', 'err');
    fail(
      ok === null
        ? 'GitHub ci sta mettendo più del solito. Le modifiche sono salvate: controlla tra qualche minuto nella Dashboard.'
        : 'Le modifiche sono salvate, ma GitHub non è riuscito a ricostruire il sito (di solito è un problema momentaneo). Riprova tra poco dalla Dashboard con «Riprova la pubblicazione».'
    );
  }
}

async function watchDeploy(sha) {
  const t0 = Date.now();
  let retried = null;
  while (Date.now() - t0 < 9 * 60 * 1000) {
    await sleep(5000);
    let run;
    try {
      const j = await gh(`/repos/${REPO}/actions/runs?head_sha=${sha}&per_page=5`);
      run = (j.workflow_runs || []).find((r) => /deploy\.yml$/.test(r.path || '') && r.id !== retried) || null;
    } catch (e) {
      if (e.status === 403) return true; // senza permesso Actions non posso controllare: il sito si aggiorna comunque
      continue;
    }
    if (!run || run.status !== 'completed') continue;
    if (run.conclusion === 'success') return true;
    if (retried) return false;
    // un errore momentaneo di GitHub Pages capita: riprovo una volta da solo
    retried = run.id;
    try { await gh(`/repos/${REPO}/actions/workflows/deploy.yml/dispatches`, { method: 'POST', body: { ref: BRANCH } }); } catch { return false; }
  }
  return null;
}

start();
