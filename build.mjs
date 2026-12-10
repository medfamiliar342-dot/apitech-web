// Generador estÃ¡tico sin dependencias: src/pages + src/partials + public -> dist
// Uso: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));

// Permite sobrescribir la URL pÃºblica (p. ej. dominio propio) desde CI.
if (process.env.SITE_URL) config.siteUrl = process.env.SITE_URL;
if (!config.siteUrl.endsWith('/')) config.siteUrl += '/';

const NAV = [
  { id: 'inicio', href: 'index.html', label: 'Inicio' },
  { id: 'servicios', href: 'servicios.html', label: 'Productos y servicios' },
  { id: 'agendamiento', href: 'agendamiento.html', label: 'Agendamiento' },
  { id: 'demo', href: 'demo.html', label: 'Demo' },
  { id: 'nosotros', href: 'nosotros.html', label: 'Nosotros' }
];

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const get = (key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), config);
const filled = (key) => {
  const v = get(key);
  return typeof v === 'string' ? v.trim() !== '' : v != null;
};

const pending = [];
const waNumber = () => String(get('contact.whatsapp') || '').replace(/\D/g, '');

function renderTokens(html, page) {
  // {{f:clave|Etiqueta}} -> valor o marca visible [COMPLETAR: Etiqueta]
  html = html.replace(/\{\{f:([\w.]+)\|([^}]+)\}\}/g, (_, key, label) => {
    if (filled(key)) return esc(get(key));
    pending.push(`${label} (${key})`);
    return `<mark class="fill" title="Campo pendiente: ${esc(key)} en site.config.json">[COMPLETAR: ${esc(label)}]</mark>`;
  });
  // {{v:clave}} -> valor sin marca (para atributos)
  html = html.replace(/\{\{v:([\w.]+)\}\}/g, (_, key) => esc(get(key) ?? ''));
  // Enlaces de contacto: si falta el dato, llevan a la pÃ¡gina de contacto.
  html = html.replace(/\{\{href:mail(?:\|([^}]*))?\}\}/g, (_, subject) => {
    if (!filled('contact.email')) return 'contacto.html';
    const q = subject ? `?subject=${encodeURIComponent(subject)}` : '';
    return `mailto:${esc(get('contact.email'))}${q}`;
  });
  html = html.replace(/\{\{href:wa(?:\|([^}]*))?\}\}/g, (_, text) => {
    if (!waNumber()) return 'contacto.html';
    const q = text ? `?text=${encodeURIComponent(text)}` : '';
    return `https://wa.me/${waNumber()}${q}`;
  });
  html = html.replace(/\{\{siteUrl\}\}/g, config.siteUrl);
  html = html.replace(/\{\{year\}\}/g, String(new Date().getFullYear()));
  // Avisos de borrador: <!--draft--> ... <!--/draft-->
  html = html.replace(/<!--draft-->([\s\S]*?)<!--\/draft-->/g, (_, inner) => (config.showDraftNotices ? inner : ''));
  return html;
}

function parsePage(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^<!--@\s*([\s\S]*?)\s*-->\s*/);
  if (!m) throw new Error(`Falta la cabecera <!--@ {...} --> en ${file}`);
  return { meta: JSON.parse(m[1]), body: raw.slice(m[0].length) };
}

const partial = (name) => fs.readFileSync(path.join(SRC, 'partials', name), 'utf8');

function buildCsp(meta) {
  const script = ["'self'", ...(meta.cspScript || [])];
  const connect = ["'self'", ...(meta.cspConnect || [])];
  if (meta.embeddedSignup && filled('meta.signupBackendUrl')) {
    try { connect.push(new URL(get('meta.signupBackendUrl')).origin); } catch { /* URL invÃ¡lida: se ignora */ }
  }
  const frame = meta.cspFrame && meta.cspFrame.length ? meta.cspFrame : ["'none'"];
  const style = ["'self'", ...(meta.cspStyle || [])];
  return [
    "default-src 'self'",
    `script-src ${script.join(' ')}`,
    `style-src ${style.join(' ')}`,
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connect.join(' ')}`,
    `frame-src ${frame.join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' mailto:"
  ].join('; ');
}

function layout(file, meta, body) {
  const out = meta.out || path.basename(file);
  const url = out === 'index.html' ? config.siteUrl : config.siteUrl + out;
  const title = meta.title === config.siteName ? meta.title : `${meta.title} | ${config.siteName}`;
  const basePath = new URL(config.siteUrl).pathname;

  const nav = NAV.map((n) => `<li><a href="${n.href}"${n.id === meta.nav ? ' aria-current="page"' : ''}>${n.label}</a></li>`).join('\n          ');
  const scripts = ['js/main.js', ...(meta.scripts || [])]
    .map((s) => `<script src="${s}" defer></script>`).join('\n  ');
  const jsonLd = meta.jsonLd
    ? `\n  <script type="application/ld+json">${JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: config.siteName,
        url: config.siteUrl,
        logo: config.siteUrl + 'assets/logo-512.png',
        description: meta.description
      })}</script>`
    : '';

  const head = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${buildCsp(meta)}">
  <meta name="referrer" content="strict-origin-when-cross-origin">${meta.is404 ? `\n  <base href="${basePath}">` : ''}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <meta name="robots" content="${meta.noindex ? 'noindex, nofollow' : 'index, follow'}">
  ${meta.is404 ? '' : `<link rel="canonical" href="${url}">`}
  <meta name="theme-color" content="#071226">
  <meta name="color-scheme" content="light">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="favicon.ico" sizes="32x32">
  <link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
  <link rel="manifest" href="site.webmanifest">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${config.siteName}">
  <meta property="og:locale" content="${config.locale}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(meta.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${config.siteUrl}assets/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="css/styles.css">${jsonLd}
</head>`;

  const header = partial('header.html').replace('{{nav}}', nav);
  const footer = partial('footer.html');
  const bodyClass = meta.bodyClass ? ` class="${meta.bodyClass}"` : '';

  const html = `${head}
<body${bodyClass}>
${header}
<main id="contenido">
${body.trim()}
</main>
${footer}
  ${scripts}
</body>
</html>
`;
  return { out, html: renderTokens(html, out) };
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

// --- Build ---
// Se vacía el contenido (no la carpeta) para no fallar si un servidor local la tiene abierta.
fs.mkdirSync(DIST, { recursive: true });
for (const e of fs.readdirSync(DIST)) fs.rmSync(path.join(DIST, e), { recursive: true, force: true });
copyDir(path.join(ROOT, 'public'), DIST);

const pages = [];
for (const name of fs.readdirSync(path.join(SRC, 'pages')).filter((f) => f.endsWith('.html')).sort()) {
  const file = path.join(SRC, 'pages', name);
  const { meta, body } = parsePage(file);
  const { out, html } = layout(file, meta, body);
  fs.writeFileSync(path.join(DIST, out), html);
  pages.push({ out, meta });
}

// ConfiguraciÃ³n pÃºblica que necesita el navegador (sin secretos).
const publicConfig = {
  contactEmail: get('contact.email') || '',
  whatsapp: waNumber(),
  embeddedSignup: {
    enabled: Boolean(get('meta.embeddedSignupEnabled')),
    appId: get('meta.appId') || '',
    configId: get('meta.configId') || '',
    graphApiVersion: get('meta.graphApiVersion') || 'v25.0',
    backendUrl: get('meta.signupBackendUrl') || ''
  }
};
fs.writeFileSync(path.join(DIST, 'js', 'site-config.js'),
  `// Generado por build.mjs. Solo datos pÃºblicos.\nwindow.APITECH_CONFIG = ${JSON.stringify(publicConfig, null, 2)};\n`);

const indexable = pages.filter((p) => !p.meta.noindex && !p.meta.is404);
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map((p) => `  <url><loc>${p.out === 'index.html' ? config.siteUrl : config.siteUrl + p.out}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.siteUrl}sitemap.xml\n`);
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

const uniquePending = [...new Set(pending)];
console.log(`âœ” ${pages.length} pÃ¡ginas generadas en dist/ (${config.siteUrl})`);
if (uniquePending.length) {
  console.log(`âš  ${uniquePending.length} campos pendientes por completar en site.config.json:`);
  for (const p of uniquePending) console.log('  - ' + p);
}
