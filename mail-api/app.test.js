import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-'));
process.env.ADMIN_PASSWORD = 'secret-test';
const { handle, transport } = await import('./app.js');

const sent = [];
transport.sendMail = async mail => { sent.push(mail); return {}; };

const server = http.createServer(handle);
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

const valid = { sujet: 'sponsoring', nom: 'Alex', email: 'alex@example.com', message: 'Bonjour, un message assez long.' };
const post = (body, ip = '1.1.1.1') =>
  fetch(`${base}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

test('health', async () => {
  assert.equal((await fetch(`${base}/health`)).status, 200);
});

test('message valide : 200 et mail envoyé avec reply-to', async () => {
  const res = await post(valid, '2.2.2.2');
  assert.equal(res.status, 200);
  assert.equal(sent.at(-1).replyTo.address, 'alex@example.com');
  assert.match(sent.at(-1).text, /Bonjour/);
});

test('champs invalides : 400', async () => {
  assert.equal((await post({ ...valid, email: 'pasunmail' }, '3.3.3.3')).status, 400);
  assert.equal((await post({ ...valid, message: 'court' }, '3.3.3.4')).status, 400);
  assert.equal((await post({}, '3.3.3.5')).status, 400);
});

test('JSON cassé : 400', async () => {
  assert.equal((await post('{pas du json', '4.4.4.4')).status, 400);
});

test("pas d'injection d'en-têtes dans le sujet ni le nom", async () => {
  await post({ ...valid, nom: 'Eve\r\nBcc: x@y.z', sujet: 'a\r\nBcc: x@y.z' }, '5.5.5.5');
  assert.doesNotMatch(sent.at(-1).subject, /[\r\n]/);
});

test('limite : 2e message de la même IP en moins d une minute = 429', async () => {
  assert.equal((await post(valid, '6.6.6.6')).status, 200);
  assert.equal((await post(valid, '6.6.6.6')).status, 429);
});

test('mauvaise route / méthode', async () => {
  assert.equal((await fetch(`${base}/autre`)).status, 404);
  assert.equal((await fetch(`${base}/api/contact`)).status, 405);
});

test('corps trop gros : 413', async () => {
  assert.equal((await post({ ...valid, message: 'x'.repeat(20000) }, '7.7.7.7')).status, 413);
});

// ---------- blog ----------
const AUTH = { Authorization: 'Bearer secret-test' };
const json = { 'Content-Type': 'application/json' };
const art = { titre: 'Premier', texte: 'Un texte.\n\nDeux.', date: '2026-01-02' };
const api = (method, url, body, headers = {}, ip = '9.9.9.9') =>
  fetch(`${base}${url}`, { method, headers: { 'X-Forwarded-For': ip, ...headers }, body });

test('blog : liste vide publique', async () => {
  const res = await api('GET', '/api/articles');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), []);
});

test('blog : sans mot de passe = 401, mauvais mot de passe = 401', async () => {
  assert.equal((await api('POST', '/api/articles', JSON.stringify(art), json)).status, 401);
  assert.equal((await api('GET', '/api/auth', undefined, { Authorization: 'Bearer nope' })).status, 401);
  assert.equal((await api('GET', '/api/auth', undefined, AUTH)).status, 200);
});

test('blog : créer, trier par date, modifier, supprimer', async () => {
  const a = await (await api('POST', '/api/articles', JSON.stringify(art), { ...json, ...AUTH })).json();
  await api('POST', '/api/articles', JSON.stringify({ ...art, titre: 'Récent', date: '2026-06-01' }), { ...json, ...AUTH });
  let list = await (await api('GET', '/api/articles')).json();
  assert.deepEqual(list.map(x => x.titre), ['Récent', 'Premier']);

  const put = await api('PUT', `/api/articles/${a.id}`, JSON.stringify({ ...art, titre: 'Modifié' }), { ...json, ...AUTH });
  assert.equal(put.status, 200);
  list = await (await api('GET', '/api/articles')).json();
  assert.ok(list.some(x => x.titre === 'Modifié'));

  assert.equal((await api('DELETE', `/api/articles/${a.id}`, undefined, AUTH)).status, 200);
  assert.equal((await api('DELETE', `/api/articles/${a.id}`, undefined, AUTH)).status, 404);
});

test('blog : article invalide = 400', async () => {
  for (const bad of [{ ...art, titre: '' }, { ...art, date: 'hier' }, { ...art, image: '../../etc/passwd' }]) {
    assert.equal((await api('POST', '/api/articles', JSON.stringify(bad), { ...json, ...AUTH })).status, 400);
  }
});

test('blog : upload image puis lecture publique', async () => {
  const png = Buffer.from('89504e470d0a1a0a', 'hex');
  const up = await api('POST', '/api/uploads', png, { ...AUTH, 'Content-Type': 'image/png' });
  assert.equal(up.status, 201);
  const { image } = await up.json();
  const got = await api('GET', `/api/uploads/${image}`);
  assert.equal(got.status, 200);
  assert.equal(got.headers.get('content-type'), 'image/png');
  assert.equal((await api('GET', '/api/uploads/..%2Fapp.js')).status, 404);
});

test('blog : upload refusé si type inconnu ou sans mot de passe', async () => {
  assert.equal((await api('POST', '/api/uploads', 'x', { ...AUTH, 'Content-Type': 'text/html' })).status, 415);
  assert.equal((await api('POST', '/api/uploads', 'x', { 'Content-Type': 'image/png' })).status, 401);
});

test('blog : trop d’essais de mot de passe = 429', async () => {
  let last;
  for (let i = 0; i < 12; i++) last = await api('GET', '/api/auth', undefined, { Authorization: 'Bearer x' }, '8.8.8.8');
  assert.equal(last.status, 429);
});
