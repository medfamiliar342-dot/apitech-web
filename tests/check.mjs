// Pruebas del sitio generado (dist/). Uso: node build.mjs && node tests/check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const errors = [];
const fail = (msg) => errors.push(msg);

const REQUIRED = ['index.html', 'servicios.html', 'agendamiento.html', 'demo.html', 'nosotros.html', 'contacto.html',
  'privacidad.html', 'terminos.html', 'eliminacion-datos.html', '404.html', 'sitemap.xml', 'robots.txt',
  'favicon.ico', 'assets/favicon.svg', 'assets/og-image.png', 'site.webmanifest', '.nojekyll'];
for (const f of REQUIRED) if (!fs.existsSync(path.join(DIST, f))) fail(`Falta ${f}`);

const htmlFiles = fs.readdirSync(DIST).filter((f) => f.endsWith('.html'));
const ids = {};
const docs = {};
for (const f of htmlFiles) {
  const html = fs.readFileSync(path.join(DIST, f), 'utf8');
  docs[f] = html;
  ids[f] = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
}

for (const [f, html] of Object.entries(docs)) {
  if (!/<html lang="es">/.test(html)) fail(`${f}: falta lang="es"`);
  if (!/<title>[^<]{5,}<\/title>/.test(html)) fail(`${f}: falta <title>`);
  if (!/<meta name="description" content="[^"]{30,}">/.test(html)) fail(`${f}: meta description ausente o corta`);
  if (!/<meta name="viewport"/.test(html)) fail(`${f}: falta viewport`);
  if (!/Content-Security-Policy/.test(html)) fail(`${f}: falta CSP`);
  if (f !== '404.html' && !/<link rel="canonical" href="https:\/\//.test(html)) fail(`${f}: falta canonical absoluto`);
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) fail(`${f}: debe tener exactamente un <h1> (tiene ${h1})`);
  if (/\sstyle="/.test(html)) fail(`${f}: atributo style en lÃ­nea (lo bloquea la CSP)`);
  if (/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/.test(html)) fail(`${f}: script en lÃ­nea (lo bloquea la CSP)`);
  if (/\{\{[^}]*\}\}|<!--@/.test(html)) fail(`${f}: quedÃ³ una plantilla sin procesar`);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(m[0])) fail(`${f}: imagen sin alt: ${m[0]}`);

  // Enlaces y recursos internos
  for (const m of html.replace(/<base [^>]*>/, '').matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = m[1];
    if (/^(https?:|mailto:|tel:|data:)/.test(url)) continue;
    const [file, hash] = url.split('#');
    const target = file === '' ? f : file.split('?')[0];
    if (target && !fs.existsSync(path.join(DIST, target))) { fail(`${f}: enlace roto -> ${url}`); continue; }
    if (hash && target.endsWith('.html') && !ids[target]?.has(hash)) fail(`${f}: ancla inexistente -> ${url}`);
    if (hash && target.endsWith('icons.svg')) {
      const svg = fs.readFileSync(path.join(DIST, target), 'utf8');
      if (!svg.includes(`id="${hash}"`)) fail(`${f}: icono inexistente -> ${hash}`);
    }
  }
}

// Las pÃ¡ginas legales deben enlazarse desde todas las pÃ¡ginas (pie de pÃ¡gina).
for (const [f, html] of Object.entries(docs)) {
  for (const legal of ['privacidad.html', 'terminos.html', 'eliminacion-datos.html']) {
    if (!html.includes(`href="${legal}"`)) fail(`${f}: no enlaza a ${legal}`);
  }
}

// Contenido legal mÃ­nimo
const priv = docs['privacidad.html'] || '';
for (const must of ['Ley Estatutaria 1581 de 2012', 'sensibles', 'WhatsApp', 'Google Calendar', 'inteligencia artificial', 'Superintendencia de Industria y Comercio'])
  if (!priv.includes(must)) fail(`privacidad.html: no menciona "${must}"`);

// Sitemap
const sitemap = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
for (const p of ['privacidad.html', 'terminos.html', 'eliminacion-datos.html']) if (!sitemap.includes(p)) fail(`sitemap.xml sin ${p}`);
if (sitemap.includes('404.html') || sitemap.includes('conectar-whatsapp')) fail('sitemap.xml incluye pÃ¡ginas no indexables');

// BÃºsqueda de secretos en todo el repositorio (excepto node_modules, .git y dist)
const SECRET_PATTERNS = [
  [/EAA[A-Za-z0-9]{30,}/, 'token de acceso de Meta'],
  [/\bsk-[A-Za-z0-9]{20,}/, 'clave API tipo sk-'],
  [/\bgsk_[A-Za-z0-9]{20,}/, 'clave de Groq'],
  [/AIza[0-9A-Za-z_-]{35}/, 'clave de Google API'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'clave privada'],
  [/"?(app_?secret|access_?token|client_secret)"?\s*[:=]\s*"[^"]{8,}"/i, 'secreto en configuraciÃ³n']
];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(html|js|mjs|json|css|md|yml|yaml|txt|xml|svg|py)$/.test(e.name)) {
      const text = fs.readFileSync(p, 'utf8');
      for (const [re, label] of SECRET_PATTERNS) if (re.test(text)) fail(`Posible ${label} en ${path.relative(ROOT, p)}`);
    }
  }
}
walk(ROOT);

if (errors.length) {
  console.error(`âœ– ${errors.length} problema(s):`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log(`âœ” Todas las pruebas pasaron (${htmlFiles.length} pÃ¡ginas revisadas)`);
