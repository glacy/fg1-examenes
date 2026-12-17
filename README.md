# fg1-examenes

Archivo histórico de exámenes y soluciones del curso **Física General I** del
Instituto Tecnológico de Costa Rica, publicado como sitio estático con
**Astro 7** y **Starlight 0.43**.

Incluye 30 exámenes de los semestres 2025-I a 2026-II (parciales,
extraordinarios, reposiciones y suficiencia). Cada examen publica sus
instrucciones, formulario (notación matemática con KaTeX), reactivos de
selección única con clave de respuestas, problemas de desarrollo con
soluciones plegables y descargas en PDF (examen limpio y con soluciones).

**Proyecto de código abierto.** El código del sitio es de Gerardo Lacy Mora
(licencia MIT) y el contenido de los exámenes es autoría de la Cátedra de
Física General I del ITCR (licencia CC BY-NC-SA 4.0) — ver [Licencia](#licencia).
El repo tiene un enlace directo a GitHub en el encabezado del sitio, junto al
selector de tema.

## Contenido del sitio

- **Landing** (`/`): índice de exámenes por semestre con filtros por tema
  (chips accesibles, WCAG AA/AAA), contadores y descargas
- **Páginas de examen** (`/examenes/<semestre>/<examen>/`): contenido en
  Markdown con matemáticas renderizadas por KaTeX y soluciones colapsables
- **PDFs** (`/pdf/<semestre>/<examen>/`): carta, en dos variantes por examen
- **Temas por examen**: vectores, cinemática, dinámica, trabajo y energía,
  cantidad de movimiento, rotación, equilibrio estático y gravitación

## Requisitos

- Node 22 (ver `.nvmrc`)
- npm
- Para regenerar PDFs: Chromium de Playwright (`npx playwright install chromium`)

## Desarrollo

```bash
npm install          # dependencias
npm run dev          # servidor de desarrollo
npm run build        # build de producción → dist/
npm run preview      # sirve dist/ localmente
```

## Estructura del repo

```
astro.config.mjs              # Starlight (locale es, sidebar, KaTeX),
                              #   procesador unified + remark/rehype math
src/content.config.ts         # Collection docs: semestre, tipo, fecha,
                              #   conSolucion, keywords (zod)
src/lib/temas.ts              # VOCABULARIO CANÓNICO de temas y tipos de
                              #   examen (fuente única del sitio)
src/lib/sidebar-examenes.mjs  # Sidebar de exámenes (generado; no editar)
src/pages/index.astro         # Landing: filtros por tema + tabla de temas
src/styles/custom.css         # Fixes KaTeX, colores de soluciones,
                              #   marcadores A) B) C), CSS de impresión
src/content/docs/examenes/<semestre>/   # Páginas de examen (.md)
public/figuras/               # Figuras SVG/PNG de los exámenes
public/pdf/<semestre>/        # PDFs carta (2 variantes por examen)
public/soluciones-toggle.js   # Colapso de soluciones + botón global
scripts/pdf.mjs               # Genera los PDFs (Playwright/Chromium)
scripts/audit-wcag.mjs        # Auditoría de contraste WCAG de la landing
amplify.yml                   # Build spec de AWS Amplify Hosting
.nvmrc                        # Versión de Node (22)
```

## Contenido: cómo editar un examen

Las páginas de examen son Markdown plano (no MDX). El frontmatter controla la
publicación:

```yaml
title: Primer examen parcial — I Semestre 2026
semestre: 2026-i                  # agrupa el examen en la landing
tipo: primer-parcial              # ordena dentro del semestre
fecha: "2026-04-20"               # entrecomillada (YAML la parsearía como fecha)
conSolucion: true
keywords: [cinematica, vectores]  # temas para los filtros (deben existir en src/lib/temas.ts)
descargas:                        # enlaces de la sección Descargas
  - { etiqueta: "Examen (PDF)", href: "/pdf/2026-i/primer-parcial/primer-parcial.pdf" }
```

Las soluciones van como admoniciones nativas de Starlight colapsables:

```md
:::note[Solución del problema]
…procedimiento y $\boxed{resultado}$…
:::
```

Al agregar o editar exámenes, ejecuta `npm run build`: valida el schema,
el vocabulario de temas/keywords y el sidebar.

## Reglas técnicas importantes

1. **No actualices `katex`** más allá de `0.18.1` ni quites el campo
   `overrides` de `package.json` (ni el de `pnpm-workspace.yaml`): rehype-katex
   declara `^0.16` y un KaTeX distinto rompe el render de `\vec{}` y de los
   marcos `\boxed{}`. Tras un `pnpm install`, verifica con `npm ls katex`.
2. **El procesador Markdown es `unified()` de `@astrojs/markdown-remark`**
   configurado en `astro.config.mjs` (Sätteri, el default de Astro 7, no
   soporta `remarkPlugins`).
3. **Las páginas de examen son `.md`** (no MDX): el contenido matemático con
   llaves `{}` choca con la sintaxis JSX de MDX.
4. **Fechas del frontmatter entrecomilladas** (`fecha: "2026-04-20"`): sin
   comillas, YAML las parsea como fecha y el schema (string) falla.
5. **El CSS de KaTeX** se carga vía `customCss: […, 'katex/dist/katex.min.css']`;
   quitarlo deja las fórmulas sin estilos ni fuentes.

## Verificación tras cambios

```bash
npm run build                   # debe completar sin errores
node scripts/audit-wcag.mjs     # contraste WCAG 2.x (AA/AAA) de la landing
```

## Licencia

Dos licencias, según el material:

| Material | Autoría | Licencia |
|---|---|---|
| Código del sitio (componentes, estilos, scripts, config) | Gerardo Lacy Mora | [MIT](LICENSE) |
| Exámenes, soluciones, formularios y figuras | Cátedra de Física General I, ITCR | [CC BY-NC-SA 4.0](LICENSE-CONTENT.md) |

El contenido evaluativo puede compartirse y adaptarse con atribución a la
Cátedra, sin fines comerciales y compartiendo derivados bajo la misma
licencia. El código puede usarse, modificarse y redistribuirse libremente,
incluso comercialmente, conservando el aviso de licencia.

## Despliegue en AWS Amplify

Desplegado en AWS Amplify Hosting conectado a GitHub: **cada push a `main`
redeployea automáticamente** (`amplify.yml`: Node 22 → `npm ci` →
`npm run build`, artefactos en `dist/`).

### Configuración inicial (referencia)

1. AWS Console → **Amplify Hosting** → *Deploy new app* → conectar GitHub →
   repo y rama `main`. Amplify lee `amplify.yml` automáticamente.
2. La URL queda en `https://main.<id>.amplifyapp.com`.
3. Opcional: dominio propio en *Domain management*. Al fijarlo, añade
   `site: 'https://tu-dominio'` en `astro.config.mjs` (activa el sitemap y
   las URLs canónicas) y haz push.

### Troubleshooting: error `.omega/.amplify`

Amplify Gen 3 autodetecta Astro como framework SSR y espera el directorio del
adapter (`.omega/.amplify`). Este sitio es **100% estático**: el build produce
`dist/` y el adapter nunca corre.

**Solución**: consola de Amplify → App settings → Build settings → Edit →
activar *Customize build output settings* y fijar **Output directory: `dist`**.
Guardar y reintentar el despliegue.
