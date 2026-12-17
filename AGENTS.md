# AGENTS.md — Sitio Astro/Starlight (Física General I)

Documentación del sitio construido con **Astro 7.5** y **Starlight 0.43** para
publicar los exámenes históricos del curso Física General I (ITCR). El contexto
completo del proyecto, el pipeline de migración LaTeX→Markdown y las
restricciones técnicas están en el `AGENTS.md` de la raíz del repositorio
(`/home/glacy/examenes_migracion/AGENTS.md`) — consúltalo antes de tocar
contenido o el pipeline de `scripts/`.

## Desarrollo

Al iniciar el servidor de desarrollo, usar modo background:

```
astro dev --background
```

Administra el servidor con `astro dev stop`, `astro dev status` y
`astro dev logs`.

Build de producción (valida schema de content collections, KaTeX y enlaces):

```
npm run build
```

## Estructura relevante

```
astro.config.mjs          # Starlight: i18n es, sidebar por semestre, KaTeX,
                          #   head con soluciones-toggle.js, customCss
src/content.config.ts     # Collection `docs` con docsSchema extendido:
                          #   semestre, tipo, fecha, conSolucion, keywords
src/lib/temas.ts          # VOCABULARIO CANÓNICO de temas y tipos de examen
                          #   (fuente única; migrar.py lo valida desde aquí)
src/lib/sidebar-examenes.mjs  # GENERADO por migrar.py --todos (no editar a
                              #   mano); lo importa astro.config.mjs
src/styles/custom.css     # Fixes KaTeX (acentos \vec, alineación), estilos
                          #   .respuesta/.rojo/.solucion, @counter-style
                          #   opcion-marker (A) B) C) D)), CSS de impresión
src/content/docs/
  index.md                # Landing (índice por semestre — estático por ahora)
  examenes/<semestre>/    # Páginas de examen generadas por scripts/migrar.py
public/figuras/           # Figuras SVG/PNG (generadas por scripts/figuras.py)
public/soluciones-toggle.js  # Botón global mostrar/ocultar soluciones
```

## Reglas al editar contenido o config

1. **No actualizar `katex`** más allá de `0.18.1` ni quitar el pin del
   `overrides` de `package.json` ni el de `pnpm-workspace.yaml`: rehype-katex
   declara `^0.16` y un KaTeX distinto rompe el render de `\vec{}` y de
   `\boxed` — el markup del HTML renderizado cambia entre versiones y deja de
   coincidir con el CSS (detalles en el AGENTS.md raíz). Tras un
   `pnpm install`, verificar con `npm ls katex`.
2. **El procesador Markdown es `unified()` de `@astrojs/markdown-remark`** (no
   `markdown.remarkPlugins`, que Sätteri de Astro 7 no soporta). No migrar a
   otra API sin probar el math del piloto.
3. **Las páginas de examen son `.md`** (no MDX). La interactividad es HTML
   crudo (`<details class="solucion">`, spans `.respuesta`/`.rojo`); no
   introducir componentes MDX en páginas generadas.
4. **Cambiar el vocabulario de temas**: edita `src/lib/temas.ts` (const
   `TEMAS` + etiquetas). `scripts/migrar.py` y `scripts/qa.py` lo leen para
   validar el frontmatter; actualiza también la tabla de temas del landing.
5. **Sidebar**: una entrada `autogenerate` por semestre en `astro.config.mjs`.
   Los títulos de las páginas vienen del frontmatter `title` del .md.
6. **Fechas en frontmatter entrecomilladas** (`fecha: "2026-04-20"`) o YAML
   las parsea como Date y el schema (string) falla.
7. **CSS de KaTeX** se carga vía `customCss: [..., 'katex/dist/katex.min.css']`
   en `astro.config.mjs`; quitarlo deja el math sin estilos y fuentes.

## Verificación tras cambios

```bash
npm run build                        # sin errores + sin warnings de deprecación
cd .. && python3 scripts/qa.py      # páginas .md válidas
npm run pdf -- --examen 2026-i/primer-parcial   # PDFs de prueba (Playwright)
```

`playwright` es dependencia de desarrollo (`-D`); si el navegador falta,
`npx playwright install chromium`. Los PDFs salen en `../pdfs/<semestre>/`.

Comprobaciones visuales rápidas en el HTML de `dist/`:
- `grep -c "katex-accent"` > 0 y `grep -c 'class="mord accent"'` = 0
  (markup KaTeX 0.18.1).
- Cada ítem de selección única contiene su `<ol>` de opciones anidado dentro
  del `<li>` (no opciones seguidas en un párrafo).
- `<details class="solucion">` presentes (clave + soluciones de desarrollo).
