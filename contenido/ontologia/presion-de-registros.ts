import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'presion-de-registros',
  nombre: 'presión de registros',
  ingles: 'register pressure',
  variantes: ['register pressure'],
  necesidad:
    'En un kernel hay momentos en los que hacen falta muchos valores a la vez y otros en los que casi ninguno. Lo que decide cuántos registros se llevan los hilos es el peor momento.',
  definicion:
    'Cuántos registros necesita un kernel en el punto en el que tiene más valores vivos. Un valor está vivo desde que se calcula hasta la última vez que se usa.',
  frontera:
    'No la da el número de variables declaradas. Dos variables que no están vivas a la vez pueden ocupar el mismo registro, y una sola expresión larga puede necesitar varios.',
  falsosAmigos: [
    {
      palabra: 'presión',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con cuántas veces se leen o se escriben los registros, sino con cuántos están ocupados a la vez.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'derrame',
      vinculo: 'presupone',
      explicacion: 'Es lo que hace el compilador cuando la presión pasa de los registros que hay.',
    },
    {
      termino: 'ocupacion',
      vinculo: 'se-distingue-de',
      explicacion: 'La presión es de un hilo. Cuanto más alta, menos hilos caben en el SM.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.2.7.1' }],
});
