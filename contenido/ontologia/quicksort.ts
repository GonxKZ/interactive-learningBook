import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'quicksort',
  nombre: 'quicksort',
  ingles: 'quicksort',
  variantes: ['quicksorts', 'ordenación rápida', 'quick sort'],
  necesidad:
    'Mergesort necesita otro array del mismo tamaño, y copia cada número muchas veces aunque ya esté cerca de su sitio.',
  definicion:
    'Manera de ordenar que elige un elemento, el pivote, pone a un lado los menores y al otro los mayores, y hace lo mismo con cada lado.',
  frontera:
    'No pide otro array, pero puede desordenar a los que empatan. Si el pivote sale siempre el menor o el mayor, el tiempo crece con el cuadrado.',
  falsosAmigos: [
    {
      palabra: 'qsort',
      idioma: 'en',
      aclaracion: 'Una función de la biblioteca de C. La norma de C no dice qué algoritmo usa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recursion',
      vinculo: 'presupone',
      explicacion: 'Cada lado se ordena de la misma manera.',
    },
    {
      termino: 'mergesort',
      vinculo: 'se-distingue-de',
      explicacion: 'Mergesort parte sin mirar y trabaja al juntar.',
    },
    {
      termino: 'caso-peor',
      vinculo: 'presupone',
      explicacion: 'Es cuadrático, y con un pivote al azar casi nunca se da.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6046j-2015-lec06',
      lugar: 'p. 3',
    },
    {
      recurso: 'mehlhorn-sanders-2007-toolbox',
      lugar: 'p. 109',
    },
  ],
});
