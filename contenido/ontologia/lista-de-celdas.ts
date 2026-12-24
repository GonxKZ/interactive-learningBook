import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lista-de-celdas',
  nombre: 'lista de celdas',
  ingles: 'cell list',
  variantes: ['listas de celdas', 'cell list', 'cell lists', 'linked cell'],
  necesidad:
    'Con fuerzas de corto alcance, casi todas las parejas están demasiado lejos, y mirarlas una a una para descartarlas es casi todo el trabajo.',
  definicion:
    'Las partículas de una caja agrupadas por la celda de una rejilla en la que están, con un índice que dice dónde empieza cada celda. Si las celdas miden lo que alcanza la fuerza, a cada partícula le basta con mirar la suya y las de alrededor.',
  frontera:
    'Hay que rehacerla cuando las partículas se mueven. Solo sirve si la fuerza deja de notarse a cierta distancia, y rinde poco si casi todas las partículas acaban en la misma celda.',
  falsosAmigos: [
    {
      palabra: 'lista',
      idioma: 'es',
      aclaracion:
        'Las primeras eran listas enlazadas, una por celda. En una GPU suelen ser dos vectores, el de las partículas ordenadas y el de los inicios.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ordenacion-estable',
      vinculo: 'se-distingue-de',
      explicacion:
        'Para agrupar por celdas vale cualquier ordenación. Tiene que ser estable cuando se quiere que las sumas salgan siempre en el mismo orden.',
    },
    {
      termino: 'suma-de-prefijos-paralela',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una manera de sacar los inicios, a partir de cuántas partículas hay en cada celda.',
    },
  ],
  citas: [{ recurso: '17-2023-cmu-15418-lec08-perf2', lugar: 'págs. 55 a 61' }],
});
