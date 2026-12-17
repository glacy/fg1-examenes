// Colapso de las asides de solución (directivas :::note) + botón global.
// Cada aside de solución dentro de un examen arranca colapsado; el título
// lo expande/colapsa y el botón global cambia todas a la vez.
const preparar = () => {
	document
		.querySelectorAll('.examen .starlight-aside--note')
		.forEach((aside) => {
			aside.classList.add('solucion-toggle', 'solucion-cerrada');
			const titulo = aside.querySelector('.starlight-aside__title');
			titulo?.addEventListener('click', () => {
				const cerrada = aside.classList.toggle('solucion-cerrada');
				aside.classList.toggle('solucion-abierta', !cerrada);
			});
		});
};
preparar();

document.addEventListener('click', (e) => {
	const btn = e.target.closest('.mostrar-soluciones');
	if (!btn) return;
	const abrir = btn.dataset.estado !== 'abiertas';
	document
		.querySelectorAll('.examen .starlight-aside--note')
		.forEach((aside) => {
			aside.classList.toggle('solucion-cerrada', !abrir);
			aside.classList.toggle('solucion-abierta', abrir);
		});
	btn.dataset.estado = abrir ? 'abiertas' : 'cerradas';
	btn.textContent = abrir ? 'Ocultar todas las soluciones' : 'Mostrar todas las soluciones';
});
