import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'robar-y-forzar',
  nombre: 'robar y forzar',
  ingles: 'steal and force',
  variantes: ['robar', 'forzar', 'steal', 'no-force'],
  necesidad:
    'Las páginas que cambia una transacción tienen que ir al disco en algún momento, y puede ser antes de que confirme, al confirmar o después.',
  definicion:
    'Dos decisiones sobre cuándo se escriben las páginas. Se roba si una con cambios sin confirmar puede ir al disco para hacer sitio. Se fuerza si todas las de una transacción tienen que estar en el disco antes de contestar que ha confirmado.',
  frontera:
    'Hablan de las páginas de datos. El registro se fuerza siempre al confirmar, también en un sistema que no fuerza. Robar no estropea nada mientras quede apuntado lo que había antes.',
  falsosAmigos: [
    {
      palabra: 'robar trabajo',
      idioma: 'es',
      aclaracion:
        'En un planificador de hilos, quien no tiene tareas coge las de otro. Allí es bueno para quien roba y aquí se roba el sitio en la memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'deshacer-y-rehacer',
      vinculo: 'se-distingue-de',
      explicacion: 'Robar obliga a saber deshacer, y no forzar, a saber rehacer.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_20_database_logging_recovery_notes', lugar: '§2, pp. 1-2' },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§6.4, p. 89',
    },
  ],
});
