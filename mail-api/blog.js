import { randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = process.env.DATA_DIR ?? './data';
const UPLOADS = path.join(DATA_DIR, 'uploads');
const FILE = path.join(DATA_DIR, 'articles.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? '';

export const MAX_JSON = 60_000;
export const MAX_IMAGE = 6_000_000;
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const NAME_RE = /^[a-f0-9]{24}\.(jpg|png|webp)$/;

const fails = new Map();   // ip -> { n, t } : freine les essais de mot de passe
const FAIL_MAX = 10;
const FAIL_WINDOW = 60_000;

const clean = (v, max) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);

async function load() {
  try { return JSON.parse(await readFile(FILE, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return []; throw e; }
}

let queue = Promise.resolve();   // une seule écriture à la fois
const save = list => (queue = queue.then(async () => {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  await writeFile(tmp, JSON.stringify(list, null, 2));
  await rename(tmp, FILE);
}));

export function isAdmin(req, ip) {
  if (!ADMIN_PASSWORD) return 'disabled';
  const f = fails.get(ip);
  if (f && f.n >= FAIL_MAX && Date.now() - f.t < FAIL_WINDOW) return 'locked';
  const given = Buffer.from((req.headers.authorization ?? '').replace(/^Bearer /, ''));
  const real = Buffer.from(ADMIN_PASSWORD);
  const ok = given.length === real.length && timingSafeEqual(given, real);
  if (ok) { fails.delete(ip); return 'ok'; }
  fails.set(ip, { n: (f && Date.now() - f.t < FAIL_WINDOW ? f.n : 0) + 1, t: Date.now() });
  return 'denied';
}

setInterval(() => {
  const limit = Date.now() - FAIL_WINDOW;
  for (const [ip, f] of fails) if (f.t < limit) fails.delete(ip);
}, FAIL_WINDOW).unref();

function parseArticle(data) {
  const titre = clean(data.titre, 150);
  const texte = String(data.texte ?? '').replace(/\r/g, '').trim().slice(0, 40_000);
  const date = String(data.date ?? '');
  const image = data.image ? String(data.image) : undefined;
  if (!titre || !texte || !DATE_RE.test(date) || Number.isNaN(Date.parse(date))) return null;
  if (image && !NAME_RE.test(image)) return null;
  const legende = clean(data.legende, 200) || undefined;
  return { titre, texte, date, ...(image && { image }), ...(legende && { legende }) };
}

/**
 * Gère /api/articles, /api/auth et /api/uploads.
 * `ctx` fournit send, readJson, readBuffer et l'IP ; renvoie false si la route n'est pas la sienne.
 */
export async function handleBlog(req, res, ctx) {
  const url = new URL(req.url, 'http://x');
  const { send, readJson, readBuffer, ip } = ctx;
  const p = url.pathname;

  // ----- image publique
  let m = p.match(/^\/api\/uploads\/([^/]+)$/);
  if (m) {
    if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' }), true;
    if (!NAME_RE.test(m[1])) return send(res, 404, { error: 'not_found' }), true;
    try {
      const buf = await readFile(path.join(UPLOADS, m[1]));
      res.writeHead(200, {
        'Content-Type': MIME[m[1].split('.')[1]],
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(buf);
    } catch { send(res, 404, { error: 'not_found' }); }
    return true;
  }

  // ----- liste publique
  if (p === '/api/articles' && req.method === 'GET') {
    const list = (await load()).sort((a, b) => b.date.localeCompare(a.date));
    send(res, 200, list);
    return true;
  }

  const isArticles = p === '/api/articles' || /^\/api\/articles\/[a-f0-9]+$/.test(p);
  if (!isArticles && p !== '/api/auth' && p !== '/api/uploads') return false;

  // ----- tout le reste demande le mot de passe
  const auth = isAdmin(req, ip);
  if (auth !== 'ok') {
    const status = { disabled: 503, locked: 429, denied: 401 }[auth];
    send(res, status, { error: auth });
    return true;
  }

  if (p === '/api/auth') {
    if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' }), true;
    send(res, 200, { ok: true });
    return true;
  }

  try {
    if (p === '/api/uploads') {
      if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' }), true;
      const ext = TYPES[(req.headers['content-type'] ?? '').split(';')[0]];
      if (!ext) { await readBuffer(req, MAX_IMAGE).catch(() => {}); return send(res, 415, { error: 'type' }), true; }
      const buf = await readBuffer(req, MAX_IMAGE);
      if (!buf.length) return send(res, 400, { error: 'empty' }), true;
      const name = `${randomBytes(12).toString('hex')}.${ext}`;
      await mkdir(UPLOADS, { recursive: true });
      await writeFile(path.join(UPLOADS, name), buf);
      send(res, 201, { image: name });
      return true;
    }

    m = p.match(/^\/api\/articles\/([a-f0-9]+)$/);
    const id = m?.[1];

    if (p === '/api/articles' && req.method === 'POST') {
      const art = parseArticle(await readJson(req, MAX_JSON));
      if (!art) return send(res, 400, { error: 'invalid' }), true;
      const list = await load();
      const created = { id: randomBytes(6).toString('hex'), ...art };
      await save([...list, created]);
      send(res, 201, created);
      return true;
    }

    if (id && req.method === 'PUT') {
      const art = parseArticle(await readJson(req, MAX_JSON));
      if (!art) return send(res, 400, { error: 'invalid' }), true;
      const list = await load();
      const i = list.findIndex(a => a.id === id);
      if (i < 0) return send(res, 404, { error: 'not_found' }), true;
      const old = list[i];
      list[i] = { id, ...art };
      await save(list);
      if (old.image && old.image !== art.image) unlink(path.join(UPLOADS, old.image)).catch(() => {});
      send(res, 200, list[i]);
      return true;
    }

    if (id && req.method === 'DELETE') {
      const list = await load();
      const old = list.find(a => a.id === id);
      if (!old) return send(res, 404, { error: 'not_found' }), true;
      await save(list.filter(a => a.id !== id));
      if (old.image) unlink(path.join(UPLOADS, old.image)).catch(() => {});
      send(res, 200, { ok: true });
      return true;
    }
  } catch (e) {
    if (e.message === 'too_large') return send(res, 413, { error: 'too_large' }), true;
    if (e.message === 'bad_json') return send(res, 400, { error: 'bad_json' }), true;
    console.error('blog :', e);
    send(res, 500, { error: 'server' });
    return true;
  }

  send(res, 405, { error: 'method_not_allowed' });
  return true;
}
