import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tarea-de-respaldo',
  nombre: 'tarea de respaldo',
  ingles: 'backup task',
  variantes: ['backup task', 'copia de respaldo'],
  necesidad:
    'Un trabajo no acaba hasta que acaba su última tarea, y basta una máquina lenta para retrasarlo entero.',
  definicion:
    'Segunda copia de una tarea que sigue a medias cuando el trabajo está casi terminado. Se ejecuta en otra máquina, y vale la que acabe antes.',
  frontera:
    'No espera a saber si la primera va lenta. Solo se puede hacer si ejecutar dos veces la tarea no estropea nada.',
  falsosAmigos: [
    {
      palabra: 'copia de seguridad',
      idioma: 'es',
      aclaracion: 'No guarda datos por si se pierden. Repite un trabajo por si el otro no termina.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'map-reduce',
      vinculo: 'parte-de',
      explicacion: 'Es lo que hace el maestro con las últimas tareas.',
    },
  ],
  citas: [{ recurso: '16_pap_2004_dean_ghemawat_mapreduce_osdi', lugar: '§3.6, p. 6' }],
});
