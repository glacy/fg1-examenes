/**
 * Vocabulario canónico de temas para los exámenes de Física General I.
 *
 * Este listado alimenta:
 *  - La validación del campo `keywords` del frontmatter (content.config.ts)
 *  - Los futuros filtros por tema (página de índice, búsqueda por tema)
 *
 * Para agregar un tema nuevo: añadir el slug aquí y en `ETIQUETAS_TEMAS`.
 */
export const TEMAS = [
	'vectores',
	'cinematica',
	'dinamica',
	'trabajo-energia',
	'momento-lineal',
	'rotacion',
	'equilibrio',
	'gravitacion',
] as const;

export type Tema = (typeof TEMAS)[number];

/** Etiqueta legible para mostrar en la interfaz. */
export const ETIQUETAS_TEMAS: Record<Tema, string> = {
	vectores: 'Vectores',
	cinematica: 'Cinemática',
	dinamica: 'Dinámica (leyes de Newton)',
	'trabajo-energia': 'Trabajo y energía',
	'momento-lineal': 'Cantidad de movimiento',
	rotacion: 'Rotación y momento angular',
	equilibrio: 'Equilibrio estático',
	gravitacion: 'Gravitación',
};

/** Descripción breve para la tabla de temas de la landing. */
export const DESCRIPCIONES_TEMAS: Record<Tema, string> = {
	vectores: 'Operaciones vectoriales, componentes, producto escalar y vectorial',
	cinematica: 'MRU, MRUA, tiro parabólico, caída libre, movimiento circular',
	dinamica: 'Leyes de Newton, fricción, planos inclinados',
	'trabajo-energia': 'Trabajo, energía cinética y potencial, conservación de la energía',
	'momento-lineal': 'Impulso, colisiones, sistemas de partículas',
	rotacion: 'Cinemática y dinámica rotacional, momento de inercia y momento angular',
	equilibrio: 'Equilibrio estático, centro de masa',
	gravitacion: 'Ley de gravitación universal',
};

/** Tipos de examen reconocidos. */
export const TIPOS_EXAMEN = [
	'primer-parcial',
	'primer-parcial-extraordinario',
	'segundo-parcial',
	'segundo-parcial-extraordinario',
	'tercer-parcial',
	'tercer-parcial-extraordinario',
	'reposicion',
	'suficiencia',
] as const;

export type TipoExamen = (typeof TIPOS_EXAMEN)[number];

/** Etiqueta legible para mostrar en la interfaz. */
export const ETIQUETAS_TIPOS: Record<TipoExamen, string> = {
	'primer-parcial': 'Primer examen parcial',
	'primer-parcial-extraordinario': 'Primer examen parcial extraordinario',
	'segundo-parcial': 'Segundo examen parcial',
	'segundo-parcial-extraordinario': 'Segundo examen parcial extraordinario',
	'tercer-parcial': 'Tercer examen parcial',
	'tercer-parcial-extraordinario': 'Tercer examen parcial extraordinario',
	'reposicion': 'Examen de reposición',
	'suficiencia': 'Examen por suficiencia',
};
