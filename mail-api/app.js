import http from 'node:http';
import nodemailer from 'nodemailer';
import { handleBlog } from './blog.js';

const {
  MAIL_TO,
  MAIL_FROM,
  SMTP_HOST,
  SMTP_PORT = '587',
  SMTP_SECURE = 'false',
  SMTP_USER,
  SMTP_PASS,
} = process.env;

const MAX_BODY = 10_000;          // octets
const RATE_WINDOW_MS = 60_000;    // 1 message / minute / IP
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Sans SMTP_HOST, les mails sont seulement affichés dans les logs (utile en test). */
export const transport = SMTP_HOST
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: SMTP_SECURE === 'true',
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    })
  : nodemailer.createTransport({ jsonTransport: true });

const lastSeen = new Map();

const clean = (v, max) =>
  String(v ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};

function readBuffer(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on('data', c => {
      if (tooLarge) return;   // on ignore la suite sans couper : la réponse 413 doit pouvoir partir
      size += c.length;
      if (size > max) { tooLarge = true; chunks.length = 0; return; }
      chunks.push(c);
    });
    req.on('end', () => (tooLarge ? reject(new Error('too_large')) : resolve(Buffer.concat(chunks))));
    req.on('error', reject);
  });
}

async function readJson(req, max = MAX_BODY) {
  const buf = await readBuffer(req, max);
  try { return JSON.parse(buf.toString() || '{}'); }
  catch { throw new Error('bad_json'); }
}

export async function handle(req, res) {
  if (req.url === '/health') return send(res, 200, { ok: true });

  // derrière Nginx, l'IP du visiteur est dans X-Forwarded-For
  const ip = clean(req.headers['x-forwarded-for']?.split(',')[0] ?? req.socket.remoteAddress, 64);

  if (req.url.startsWith('/api/') && req.url !== '/api/contact'
      && await handleBlog(req, res, { send, readJson, readBuffer, ip })) return;
  if (req.url !== '/api/contact') return send(res, 404, { error: 'not_found' });
  if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' });

  let data;
  try { data = await readJson(req); }
  catch (e) { return send(res, e.message === 'too_large' ? 413 : 400, { error: e.message }); }

  const nom = clean(data.nom, 100);
  const email = clean(data.email, 200);
  const societe = clean(data.societe, 100);
  const sujet = clean(data.sujet, 50) || 'contact';
  const message = String(data.message ?? '').trim().slice(0, 5000);

  if (nom.length < 2 || !EMAIL_RE.test(email) || message.length < 10) {
    return send(res, 400, { error: 'invalid' });
  }

  const now = Date.now();
  if (now - (lastSeen.get(ip) ?? 0) < RATE_WINDOW_MS) return send(res, 429, { error: 'too_many' });
  lastSeen.set(ip, now);

  try {
    await transport.sendMail({
      from: MAIL_FROM || SMTP_USER || 'contact@localhost',
      to: MAIL_TO || 'contact@localhost',
      replyTo: { name: nom, address: email },
      subject: `[Arlequin Club] ${sujet} – ${nom}`,
      text: `Sujet : ${sujet}\nNom : ${nom}\nE-mail : ${email}\nSociété : ${societe}\n\n${message}`,
    });
    return send(res, 200, { ok: true });
  } catch (err) {
    console.error('envoi impossible :', err.message);
    lastSeen.delete(ip);
    return send(res, 502, { error: 'mail_failed' });
  }
}

// ménage de la table anti-spam
setInterval(() => {
  const limit = Date.now() - RATE_WINDOW_MS;
  for (const [ip, t] of lastSeen) if (t < limit) lastSeen.delete(ip);
}, RATE_WINDOW_MS).unref();
