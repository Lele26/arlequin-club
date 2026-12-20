import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { handle, transport } from './app.js';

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
