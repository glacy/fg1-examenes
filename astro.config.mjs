// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { unified } from '@astrojs/markdown-remark';
import { sidebarExamenes } from './src/lib/sidebar-examenes.mjs';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// https://astro.build/config
export default defineConfig({
	markdown: {
		processor: unified({
			remarkPlugins: [[remarkMath, { singleDollarTextMath: true }]],
			rehypePlugins: [[rehypeKatex, { strict: false, throwOnError: false }]],
		}),
	},
	integrations: [
		starlight({
			title: 'Física General I',
			description:
				'Exámenes históricos y soluciones del curso Física General I del Instituto Tecnológico de Costa Rica.',
			locales: { root: { label: 'Español', lang: 'es', dir: 'ltr' } },
			defaultLocale: 'root',
			logo: {
				light: './src/assets/site_logo.svg',
				dark: './src/assets/site_logo_dark.svg',
				replacesTitle: true,
			},
			customCss: ['./src/styles/custom.css', 'katex/dist/katex.min.css'],
			head: [
				{
					tag: 'script',
					attrs: { type: 'module', src: '/soluciones-toggle.js' },
				},
			],
			sidebar: sidebarExamenes,
			social: [
				{
					icon: 'github',
					label: 'Repo del sitio en GitHub',
					href: 'https://github.com/glacy/fg1-examenes',
				},
			],
			components: {
				Footer: './src/components/SiteFooter.astro',
			},
		}),
	],
});
