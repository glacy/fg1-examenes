import { defineCollection, z } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { TEMAS, TIPOS_EXAMEN } from './lib/temas';

export const collections = {
	docs: defineCollection({
		loader: docsLoader(),
		schema: docsSchema({
			extend: () =>
				z.object({
					/** Semestre académico, p. ej. `2026-i`. Solo en páginas de examen. */
					semestre: z.string().optional(),
					/** Tipo de examen dentro del semestre. */
					tipo: z.enum(TIPOS_EXAMEN).optional(),
					/** Fecha de aplicación del examen (ISO), si se conoce. */
					fecha: z.string().optional(),
					/** Si la página incluye secciones de solución. */
					conSolucion: z.boolean().default(false),
					/**
					 * Temas que cubre el examen. Vocabulario controlado en
					 * `src/lib/temas.ts`; sirve para los filtros por tema.
					 */
					keywords: z.array(z.enum(TEMAS)).default([]),
					/**
					 * Archivos descargables asociados a la página (p. ej. los
					 * PDFs carta generados por scripts/pdf.mjs).
					 */
					descargas: z
						.array(
							z.object({
								etiqueta: z.string(),
								href: z.string(),
							}),
						)
						.default([]),
				}),
		}),
	}),
};
