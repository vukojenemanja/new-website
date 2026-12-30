// Sifruje sadrzaj jednog meseca lozinkom i upisuje ga u srb/akal-snimci.html.
// Upotreba: node tools/akal-arhiva.mjs mesec.json lozinka
// Otvoreni tekst i lozinke se ne komituju.
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const [file, password] = process.argv.slice(2);
if (!file || !password) throw new Error('Upotreba: node tools/akal-arhiva.mjs mesec.json lozinka');
const month = JSON.parse(readFileSync(file, 'utf8'));
const page = new URL('../srb/akal-snimci.html', import.meta.url);
const html = readFileSync(page, 'utf8');
const re = /(<script id="akal-data" type="application\/json">)([\s\S]*?)(<\/script>)/;
const found = html.match(re);
if (!found) throw new Error('Nema akal-data bloka');

const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.trim().toLowerCase()), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 250000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(month)));
const b64 = (b) => Buffer.from(b).toString('base64');

const list = JSON.parse(found[2]).filter((m) => m.id !== month.id);
list.push({ id: month.id, salt: b64(salt), iv: b64(iv), data: b64(data) });
list.sort((a, b) => a.id.localeCompare(b.id));
writeFileSync(page, html.replace(re, (_, a, __, c) => a + JSON.stringify(list) + c));
console.log('OK', month.id, list.length, 'meseci');
