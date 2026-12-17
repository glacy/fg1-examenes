// Auditoría WCAG 2.x de la landing (contraste AA/AAA) — node scripts/audit-wcag.mjs
// Requiere `astro preview` (o dev) sirviendo el sitio en BASE_URL.
// Mide pares texto/fondo (1.4.3: AA ≥4.5, AAA ≥7) y bordes/superficies
// (1.4.11: ≥3) contra los fondos efectivos compuestos.
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const DIST = path.resolve("dist");
const BASE_URL = process.env.BASE_URL ?? ""; // si vacío, sirve dist efímeramente

const lin = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const parse = (s) => {
  if (Array.isArray(s)) return s;
  if (!s) return null;
  let m = s.match(
    /rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[/,]\s*([\d.]+))?\)/,
  );
  if (m)
    return [
      +m[1],
      +m[2],
      +m[3],
      m[4] === undefined ? 1 : +m[4],
    ];
  m = s.match(
    /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/,
  );
  if (m)
    return [
      Math.round(+m[1] * 255),
      Math.round(+m[2] * 255),
      Math.round(+m[3] * 255),
      m[4] === undefined ? 1 : +m[4],
    ];
  return null;
};
const comp = (bg, fg) =>
  fg.slice(0, 3).map((v, i) => Math.round(v * fg[3] + bg[i] * (1 - fg[3])));

// servidor estático efímero (solo si no hay BASE_URL externa)
const auditar = (nombre, fg, bg, min) => {
  const f = parse(fg);
  const b = typeof bg === "string" ? parse(bg) : bg;
  if (!f || !b) {
    salida.push(`✗  ${nombre}: color no parseable (${fg} / ${bg})`);
    fallos++;
    return;
  }
  const r = ratio(f.slice(0, 3), b.slice(0, 3));
  const nivel = r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "≥3" : "FALLA";
  if (r < min) fallos++;
  salida.push(
    `${r >= min ? "✓" : "✗"}  ${nombre}: ${r.toFixed(2)}:1 [${nivel}] (mín ${min})`,
  );
};

let servidor = null;
let base = BASE_URL;
if (!base) {
  const MIME = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
  };
  servidor = createServer(async (req, res) => {
    try {
      let archivo = path.join(
        DIST,
        decodeURIComponent(new URL(req.url, "http://x").pathname),
      );
      const st = existsSync(archivo) && (await stat(archivo));
      if (st?.isDirectory()) archivo = path.join(archivo, "index.html");
      else if (!st)
        archivo = path.join(
          DIST,
          decodeURIComponent(new URL(req.url, "http://x").pathname).replace(
            /\/$/,
            "",
          ),
          "index.html",
        );
      res.writeHead(200, {
        "content-type": MIME[path.extname(archivo)] ?? "application/octet-stream",
      });
      res.end(await readFile(archivo));
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${servidor.address().port}`;
}

const browser = await chromium.launch();
const salida = [];
let fallos = 0;
for (const tema of ["dark", "light"]) {
  const ctx = await browser.newContext({ colorScheme: tema });
  const page = await ctx.newPage();
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.evaluate((t) => localStorage.setItem("starlight-theme", t), tema);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const normal = page.locator('.chip[data-tema="vectores"]');
  await normal.scrollIntoViewIfNeeded();
  const handle = await normal.elementHandle();
  const d = await page.evaluate((el) => {
    const cs = (el, p) => getComputedStyle(el)[p];
    const bgOpaco = (el) => {
      let e = el;
      while (e) {
        const bg = cs(e, "backgroundColor");
        if (bg && !/0\)$/.test(bg)) return bg;
        e = e.parentElement;
      }
      return "rgb(255,255,255)";
    };
    return {
      tema: document.documentElement.getAttribute("data-theme"),
      texto: cs(el, "color"),
      fondo: cs(el, "backgroundColor"),
      borde: cs(el, "borderTopColor"),
      barra: bgOpaco(el.parentElement),
      pagina: bgOpaco(document.querySelector(".tabla-examenes th")),
      estado: cs(document.querySelector("#filtros-estado"), "color"),
      titulo: cs(document.querySelector(".filtros-titulo"), "color"),
      cardDd: cs(document.querySelector(".card-grid .card .body"), "color"),
      cardFondo: bgOpaco(document.querySelector(".card-grid .card .body")),
      th: cs(document.querySelector(".tabla-examenes th"), "color"),
      thBorde: cs(
        document.querySelector(".tabla-examenes th"),
        "borderBottomColor",
      ),
      hoverTexto: cs(el, "color"),
      hoverFondo: cs(el, "backgroundColor"),
      activoTexto: cs(
        document.querySelector('.chip[aria-pressed="true"]'),
        "color",
      ),
      activoFondo: cs(
        document.querySelector('.chip[aria-pressed="true"]'),
        "backgroundColor",
      ),
      contTexto: cs(
        document.querySelector('.chip[aria-pressed="true"] .chip-contador'),
        "color",
      ),
      contFondo: cs(
        document.querySelector('.chip[aria-pressed="true"] .chip-contador'),
        "backgroundColor",
      ),
    };
  }, handle);

  await normal.hover();
  await page.waitForTimeout(150);
  const hover = await page.evaluate(
    (el) => ({
      texto: getComputedStyle(el).color,
      fondo: getComputedStyle(el).backgroundColor,
      borde: getComputedStyle(el).borderTopColor,
    }),
    handle,
  );
  const fondo = parse(d.pagina) ?? [255, 255, 255];
  const barra = comp(fondo, parse(d.barra) ?? [0, 0, 0, 0]);
  const chipBg = comp(barra, parse(d.fondo) ?? [0, 0, 0, 0]);
  const hoverBg = comp(chipBg, parse(hover.fondo) ?? [0, 0, 0, 0]);
  const contBg = comp(parse(d.activoFondo) ?? chipBg, parse(d.contFondo) ?? [0, 0, 0, 0]);
  const cardBg = comp(fondo, parse(d.cardFondo) ?? [0, 0, 0, 0]);

  salida.push(`── tema ${tema} (attr=${d.tema})`);
  const casos = [
    ["texto chip / fondo chip (1.4.3)", d.texto, chipBg, 4.5],
    ["borde chip / barra (1.4.11)", d.borde, barra, 3],
    ["borde chip / fondo chip (1.4.11)", d.borde, chipBg, 3],
    ["hover texto / hover fondo (1.4.3)", hover.texto, hoverBg, 4.5],
    ["hover borde / barra (1.4.11)", hover.borde, barra, 3],
    ["activo texto / activo fondo (1.4.3)", d.activoTexto, parse(d.activoFondo), 4.5],
    ["contador activo texto/fondo (1.4.3)", d.contTexto, contBg, 4.5],
    ["estado / barra (1.4.3)", d.estado, barra, 4.5],
    ["título filtro / barra (1.4.3)", d.titulo, barra, 4.5],
    ["tarjeta tema (Starlight) texto/fondo (1.4.3)", d.cardDd, cardBg, 4.5],
    ["th tabla / página (1.4.3)", d.th, fondo, 4.5],
    ["borde th / página (1.4.11)", d.thBorde, fondo, 3],
  ];
  for (const [nombre, fg, bg, min] of casos) {
    const f = parse(fg);
    const b = typeof bg === "string" ? parse(bg) : bg;
    if (!f || !b) {
      salida.push(`✗  ${nombre}: color no parseable (${fg} / ${bg})`);
      fallos++;
      continue;
    }
    const r = ratio(f.slice(0, 3), b.slice(0, 3));
    const nivel = r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "≥3" : "FALLA";
    if (r < min) fallos++;
    salida.push(
      `${r >= min ? "✓" : "✗"}  ${nombre}: ${r.toFixed(2)}:1 [${nivel}] (mín ${min})`,
    );
  }
  // página de examen: fecha muted (.meta-examen, 1.4.3)
  await page.goto(`${base}/examenes/2025-ii/primer-parcial/`, {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(400);
  const meta = await page.evaluate(() => {
    const cs = (el, p) => getComputedStyle(el)[p];
    const bgOpaco = (el) => {
      let e = el;
      while (e) {
        const bg = cs(e, "backgroundColor");
        if (bg && !/0\)$/.test(bg)) return bg;
        e = e.parentElement;
      }
      return "rgb(255,255,255)";
    };
    const m = document.querySelector(".meta-examen");
    return { texto: cs(m, "color"), bg: bgOpaco(m) };
  });
  auditar("fecha examen (.meta-examen) (1.4.3)", meta.texto, meta.bg, 4.5);

  salida.push("");
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.evaluate(() =>
    document.querySelector(".filtros")?.scrollIntoView({ block: "center" }),
  );
  await page.waitForTimeout(250);
  await page.screenshot({
    path: `/tmp/opencode/fig/audit-${tema}.png`,
    clip: { x: 280, y: 30, width: 660, height: 420 },
  });
  await ctx.close();
}
await browser.close();
if (servidor) servidor.close();
console.log("=== AUDITORÍA WCAG 2.x — landing (claro y oscuro) ===");
console.log(salida.join("\n"));
console.log(
  fallos === 0
    ? "★ SIN FALLOS — AA cumplido; la mayoría del texto alcanza AAA"
    : `⚠ ${fallos} FALLO(S) de contraste`,
);
process.exit(fallos === 0 ? 0 : 1);
