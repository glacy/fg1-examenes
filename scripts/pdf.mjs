#!/usr/bin/env node
// pdf.mjs — Genera PDFs (carta) de las páginas de examen desde el build del
// sitio, con Chromium headless vía Playwright.
//
// Dos variantes por examen:
//   examen     → limpio: sin soluciones ni clave (CSS @media print)
//   soluciones → con soluciones abiertas y respuestas resaltadas
//                (añade la clase .con-soluciones al <html> y abre los details)
//
// Uso (desde site/):
//   npm run pdf -- --examen 2026-i/primer-parcial
//   npm run pdf -- --examen 2026-i/primer-parcial --variantes examen
//   npm run pdf -- --todos
//   npm run pdf -- --todos --build        (fuerza rebuild antes de imprimir)

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url)); // site/scripts
const SITE = path.resolve(AQUI, '..');
const RAIZ = path.resolve(SITE, '..');
const DIST = path.join(SITE, 'dist');
const DOCS = path.join(SITE, 'src', 'content', 'docs', 'examenes');

// --- argumentos ---
const args = process.argv.slice(2);
function argValor(nombre, def = undefined) {
  const i = args.indexOf(`--${nombre}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def;
}
const tiene = (n) => args.includes(`--${n}`);

const EXAMEN = argValor('examen');
const VARIANTES = (argValor('variantes') ?? 'examen,soluciones').split(',').map((v) => v.trim());
const OUT_DIR = path.resolve(RAIZ, argValor('out') ?? 'site/public/pdf');
const FORZAR_BUILD = tiene('build');
const TODOS = tiene('todos');

// --- descubrir páginas de examen ---
async function examenes_disponibles() {
  const semestres = await readdir(DOCS);
  const rutas = [];
  for (const sem of semestres.sort()) {
    for (const f of (await readdir(path.join(DOCS, sem))).filter((f) => f.endsWith('.md')).sort()) {
      rutas.push(`${sem}/${f.replace(/\.md$/, '')}`);
    }
  }
  return rutas;
}

const examenes = TODOS ? await examenes_disponibles() : [EXAMEN];
if (!examenes[0] || examenes.some((e) => !e)) {
  console.error('Uso: npm run pdf -- --examen <semestre>/<slug> | --todos [--variantes examen,soluciones] [--build]');
  process.exit(1);
}
for (const e of examenes) {
  if (!existsSync(path.join(DOCS, `${e}.md`))) {
    console.error(`No existe la página de examen: src/content/docs/examenes/${e}.md`);
    process.exit(1);
  }
}

// --- build si hace falta ---
if (FORZAR_BUILD || !existsSync(path.join(DIST, 'index.html'))) {
  console.log('▶ Construyendo el sitio (npm run build)...');
  const r = spawnSync('npm', ['run', 'build'], { cwd: SITE, stdio: 'inherit' });
  if (r.status !== 0) process.exit(1);
}

// --- servidor estático efímero para dist/ ---
const MIME = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.ttf': 'font/ttf', '.json': 'application/json', '.txt': 'text/plain',
};
const servidor = createServer(async (req, res) => {
  try {
    let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let archivo = path.join(DIST, ruta);
    const st = existsSync(archivo) && (await stat(archivo));
    if (st?.isDirectory()) archivo = path.join(archivo, 'index.html');
    else if (!st) archivo = path.join(DIST, ruta.replace(/\/$/, ''), 'index.html');
    const datos = await readFile(archivo);
    res.writeHead(200, { 'content-type': MIME[path.extname(archivo)] ?? 'application/octet-stream' });
    res.end(datos);
  } catch {
    res.writeHead(404); res.end('no encontrado');
  }
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const puerto = servidor.address().port;
const BASE = `http://127.0.0.1:${puerto}`;

// --- generar PDFs ---
const browser = await chromium.launch();
let ok = 0;
try {
  for (const examen of examenes) {
    for (const variante of VARIANTES) {
      const url = `${BASE}/examenes/${examen}/`;
      const page = await browser.newPage();
      await page.goto(url, { waitUntil: 'networkidle' });
      // las figuras del sitio son lazy: para la impresión forzamos carga
      // inmediata y esperamos a que todas las imágenes terminen.
      await page.evaluate(() => {
        document
          .querySelectorAll('img[loading="lazy"]')
          .forEach((img) => (img.loading = 'eager'));
      });
      if (variante === 'soluciones') {
        await page.evaluate(() => {
          document.documentElement.classList.add('con-soluciones');
          document
            .querySelectorAll('.examen .starlight-aside--note')
            .forEach((aside) => {
              aside.classList.remove('solucion-cerrada');
              aside.classList.add('solucion-abierta');
            });
        });
      }
      await page.waitForFunction(
        () => [...document.images].every((img) => img.complete),
        { timeout: 20000 },
      );
      // las fuentes KaTeX (WOFF2) deben estar cargadas ANTES de imprimir:
      // con la fuente de respaldo las ecuaciones se ensanchan, desbordan
      // el margen y fragmentan los marcos \boxed (bordes sueltos a mitad
      // de la línea).
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.waitForFunction(() => document.fonts.status === 'loaded', {
        timeout: 20000,
      });
      const destino = path.join(OUT_DIR, examen, variante === 'soluciones' ? `${path.basename(examen)}-soluciones.pdf` : `${path.basename(examen)}.pdf`);
      await mkdir(path.dirname(destino), { recursive: true });
      await page.pdf({
        path: destino,
        format: 'Letter',
        preferCSSPageSize: true,
        printBackground: true,
      });
      const kb = Math.round((await stat(destino)).size / 1024);
      console.log(`✓ ${destino.replace(`${RAIZ}/`, '')} (${kb} KB)`);
      ok++;
      await page.close();
    }
  }
} finally {
  await browser.close();
  servidor.close();
}
console.log(`\n${ok} PDF(s) generados en ${path.join(RAIZ, 'pdfs')}`);
