# Sitio Astro/Starlight — Física General I (ITCR)

Sitio de documentación para los exámenes históricos del curso Física General I
del Instituto Tecnológico de Costa Rica, construido con **Astro 7** y
**Starlight 0.43**. El contexto completo del proyecto y el pipeline de
migración LaTeX → Markdown están en el `AGENTS.md` de la raíz del repositorio
y en [`DOCUMENTACION.md`](../DOCUMENTACION.md).

## Desarrollo

Para iniciar el servidor de desarrollo, usa modo background:

```
astro dev --background
```

Administra el servidor con `astro dev stop`, `astro dev status` y
`astro dev logs`.

Build de producción (valida el schema de content collections, KaTeX y el
sidebar):

```
npm run build
```

## Estructura relevante

```
astro.config.mjs          # Starlight: locale root (es), sidebar generado,
                          #   KaTeX, head con soluciones-toggle.js, customCss
src/content.config.ts     # Collection `docs` con schema extendido:
                          #   semestre, tipo, fecha, conSolucion, keywords
src/lib/temas.ts          # VOCABULARIO CANÓNICO de temas y tipos de examen
                          #   (fuente única; migrar.py lo valida desde aquí)
src/lib/sidebar-examenes.mjs  # Sidebar GENERADO por migrar.py (no editar a mano)
src/pages/index.astro     # Landing dinámica (filtros por tema y solución)
src/styles/custom.css     # Fixes KaTeX, variante --solucion (verde), colapso,
                          #   incisos A) B) C), CSS de impresión/PDF
src/content/docs/examenes/<semestre>/  # Páginas de examen generadas (.md)
public/figuras/           # Figuras SVG/PNG (generadas por scripts/figuras.py)
public/pdf/               # PDFs carta GENERADOS por scripts/pdf.mjs (servidos en /pdf/)
public/soluciones-toggle.js  # Colapso de asides de solución + botón global
```

## Reglas al editar contenido o config

1. **No actualices `katex`** más allá de `0.18.1` ni quites el campo
   `overrides` de `package.json`: rehype-katex declara `^0.16` y un KaTeX
   distinto rompe el render de `\vec{}` (detalles en el AGENTS.md raíz).
2. **El procesador Markdown es `unified()` de `@astrojs/markdown-remark`**
   (Sätteri, el default de Astro 7, no soporta `remarkPlugins`).
3. **Las páginas de examen son `.md`** (no MDX). Las soluciones van como
   directivas nativas `:::note[Título]` colapsadas por
   `soluciones-toggle.js`; los resaltados son spans `.respuesta`/`.rojo`.
4. **Cambiar el vocabulario de temas**: edita `src/lib/temas.ts` y
   actualiza también la tabla de temas de la landing dinámica.
5. **Fechas en frontmatter entrecomilladas** (`fecha: "2026-04-20"`) o YAML
   las parsea como Date y el schema (string) falla.
6. **CSS de KaTeX** se carga vía `customCss: [..., 'katex/dist/katex.min.css']`;
   quitarlo deja el math sin estilos ni fuentes.

## Verificación tras cambios

```bash
npm run build                        # sin errores + sin warnings de deprecación
cd .. && python3 scripts/qa.py      # páginas .md válidas
python3 ../scripts/qa.py --dist     # HTML compilado: KaTeX + figuras
```

## Despliegue en AWS Amplify

El repo está preparado para Amplify Hosting (`amplify.yml` + `.nvmrc`, Node 22):

1. Crea el repo en GitHub y sube este directorio como raíz:
   ```
   git remote add origin git@github.com:<usuario>/<repo>.git
   git push -u origin main
   ```
2. AWS Console → **Amplify Hosting** → *Deploy new app* → conecta GitHub →
   elige el repo y la rama `main`. Amplify detecta `amplify.yml`
   (`npm ci` → `npm run build`, artefactos en `dist/`).
3. La URL queda en `https://main.<id>.amplifyapp.com`. Cada push a `main`
   redeployea automáticamente.
4. Opcional: dominio propio en *Domain management*. Al fijarlo, añade
   `site: 'https://tu-dominio'` en `astro.config.mjs` (activa el sitemap y
   las URLs canónicas) y haz push.
