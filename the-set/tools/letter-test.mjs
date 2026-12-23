// Tests the contact route on the production build with a fake mail server on this computer. No real mail is sent.
// Run: npx next build && node tools/letter-test.mjs
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';

const WEB = 3212, BARE = 3213, SMTP = 3225, box = []; let refuseMail = false, failed = 0;
const ok = (name, pass, note = '') => { console.log(pass ? 'PASS' : 'FAIL', name, pass ? '' : note); if (!pass) failed++; };

const smtp = net.createServer((s) => {
  let data = null, mail = {}; s.setEncoding('utf8'); s.write('220 fake\r\n'); let buf = ''; s.on('error', () => {});
  s.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\r\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2);
    if (data) { if (l === '.') { box.push({ ...mail, raw: data.join('\r\n') }); data = null; s.write('250 kept\r\n'); } else data.push(l); continue; }
    if (/^EHLO/i.test(l)) s.write('250-fake\r\n250-8BITMIME\r\n250-SMTPUTF8\r\n250 AUTH PLAIN\r\n'); else if (/^AUTH/i.test(l)) s.write('235 ok\r\n'); else if (/^MAIL FROM/i.test(l)) { mail = { from: l, to: [] }; s.write(refuseMail ? '550 no\r\n' : '250 ok\r\n'); } else if (/^RCPT TO/i.test(l)) { mail.to.push(l); s.write('250 ok\r\n'); } else if (/^DATA/i.test(l)) { data = []; s.write('354 go\r\n'); } else if (/^QUIT/i.test(l)) { s.end('221 bye\r\n'); } else s.write('250 ok\r\n'); } });
});
await new Promise((r) => smtp.listen(SMTP, '127.0.0.1', r));

const next = path.resolve('node_modules/next/dist/bin/next'), clean = { ...process.env, EMAIL_USER: '', EMAIL_PASS: '', TO_EMAIL: '', SMTP_HOST: '', SMTP_PORT: '' };
const start = (port, env) => { const p = spawn(process.execPath, [next, 'start', '-p', String(port)], { env: { ...clean, ...env } }); p.log = ''; p.stdout.on('data', (d) => (p.log += d)); p.stderr.on('data', (d) => (p.log += d)); return p; };
const a = start(WEB, { EMAIL_USER: 'sender@example.test', EMAIL_PASS: 'not-a-password', TO_EMAIL: 'inbox@example.test', SMTP_HOST: '127.0.0.1', SMTP_PORT: String(SMTP) }), b = start(BARE, {});
for (const port of [WEB, BARE]) for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${port}/icon.svg`); break; } catch { await new Promise((r) => setTimeout(r, 300)); } }

let n = 1; const good = { name: 'Núria Test', email: 'nuria@example.test', message: 'Hello Ilia,\nI would like a website.\n.\nThanks', kind: 'A website', extra: '' };
const post = async (body, { port = WEB, headers = {}, ip = `10.0.0.${n++}` } = {}) => { const r = await fetch(`http://127.0.0.1:${port}/api/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-real-ip': ip, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
// joins wrapped header lines, then decodes
const words = (raw) => raw.replace(/\?=\r\n[ \t]+=\?/g, '?==?').replace(/\r\n[ \t]+/g, ' ').replace(/=\?UTF-8\?Q\?(.*?)\?=/gi, (_, t) => decodeURIComponent(t.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/g, '%$1'))).replace(/=\?UTF-8\?B\?(.*?)\?=/gi, (_, t) => Buffer.from(t, 'base64').toString()).replace(/=\r\n/g, '').replace(/(?:=[0-9A-F]{2})+/g, (t) => decodeURIComponent(t.replace(/=/g, '%')));
const head = (raw) => raw.split('\r\n\r\n')[0];

try {
  let r = await post(good), m = box[0], w = m && words(m.raw);
  ok('a good letter is sent', r.status === 200 && r.ok && box.length === 1, JSON.stringify(r) + a.log.slice(-400));
  ok('it goes to TO_EMAIL only', m?.to.length === 1 && m.to[0].includes('<inbox@example.test>'), m?.to);
  ok('Reply answers the visitor', /^Reply-To: .*Núria Test.*<nuria@example\.test>/m.test(w), w); ok('subject has the name and topic', /^Subject: Letter from Núria Test \(A website\)/m.test(w), w); ok('the message arrives whole', w.includes('I would like a website.') && w.includes('Thanks') && w.includes('About: A website'), w);

  r = await post({ ...good, name: 'Eve\r\nBcc: victim@example.test\r\n\r\nInjected', kind: 'x\r\nBcc: v@example.test' }); m = box.at(-1);
  ok('line breaks in the name add no mail header', r.status === 200 && !/^Bcc:/im.test(m.raw) && m.to.length === 1 && !/^Injected/m.test(head(m.raw)), m?.raw);
  const before = box.length;
  for (const [name, change, key] of [['an empty message', { message: '  ' }, 'message'], ['a very long message', { message: 'x'.repeat(4001) }, 'message'], ['no name', { name: '' }, 'name'], ['a very long name', { name: 'x'.repeat(81) }, 'name'], ['a broken address', { email: 'nuria@example' }, 'email'], ['two addresses', { email: 'a@example.test,b@example.test' }, 'email'], ['an address with a line break', { email: 'a@example.test\r\nBcc: b@example.test' }, 'email'], ['a list instead of text', { email: ['a@example.test'] }, 'email']]) { r = await post({ ...good, ...change }); ok(`${name} is refused with a reason`, r.status === 422 && !!r.errors?.[key] && Object.keys(r.errors).length === 1, JSON.stringify(r)); }
  r = await post({ ...good, extra: 'http://spam.test' }); ok('the hidden field stops robots', r.status === 400, r.status);
  r = await post('{broken'); ok('broken data is refused', r.status === 400, r.status); r = await post('null'); ok('empty data is refused', r.status === 422, r.status);
  r = await post(good, { headers: { 'Content-Type': 'text/plain' } }); ok('other data types are refused', r.status === 415, r.status); r = await post({ ...good, message: 'x'.repeat(50_000) }); ok('huge requests are refused', r.status === 413, r.status);
  r = await post(good, { headers: { Origin: 'https://other.example' } }); ok('other websites cannot use the form', r.status === 403, r.status); ok('none of those sent mail', box.length === before, box.length - before);
  r = await post(good, { headers: { Origin: `http://127.0.0.1:${WEB}` } }); ok('the site itself can', r.status === 200, r.status);
  const got = []; for (let i = 0; i < 6; i++) got.push((await post(good, { ip: '10.9.9.9' })).status); ok('the sixth letter in an hour waits', got.join() === '200,200,200,200,200,429', got.join());
  refuseMail = true; r = await post({ ...good, message: 'SECRET WORDS in here' }); ok('a mail server failure is reported', r.status === 502 && r.reason === 'mail', JSON.stringify(r)); refuseMail = false;
  ok('the log never holds the message', a.log.includes('Contact letter not sent') && !a.log.includes('SECRET WORDS') && !a.log.includes('nuria@'), a.log.slice(-500));
  r = await post(good, { port: BARE }); ok('without mail settings it says so', r.status === 503 && r.reason === 'setup', JSON.stringify(r)); ok('GET is not allowed', (await fetch(`http://127.0.0.1:${WEB}/api/contact`)).status === 405);
} finally { a.kill(); b.kill(); smtp.close(); }
console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
