import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'radix-sort',
  nombre: 'radix sort',
  ingles: 'radix sort',
  variantes: ['radix', 'ordenación por cifras', 'radix sorts', 'LSD radix sort'],
  necesidad:
    'Comparando de dos en dos no se puede bajar de cierto número de preguntas. Si la clave es un número, se puede mirar más que cuál es menor.',
  definicion:
    'Manera de ordenar que reparte los elementos según una cifra de su clave, y repite con las demás cifras. Empezando por la que menos pesa, cada reparto tiene que ser estable.',
  frontera:
    'Solo sirve si la clave se puede partir en cifras que se ordenan por separado. Necesita otro array, y no hace ninguna comparación.',
  falsosAmigos: [
    {
      palabra: 'árbol radix',
      idioma: 'es',
      aclaracion:
        'Un árbol que busca por trozos de la clave. Comparte la idea de mirar cifras, y no ordena una lista.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ordenacion-estable',
      vinculo: 'presupone',
      explicacion:
        'Si un reparto desordenara a los que empatan, se perdería lo hecho con las cifras anteriores.',
    },
    {
      termino: 'mergesort',
      vinculo: 'alternativa-a',
      explicacion: 'Los dos usan otro array. Radix no compara.',
    },
  ],
  citas: [
    {
      recurso: 'mehlhorn-sanders-2007-toolbox',
      lugar: 'pp. 116 y 117',
    },
  ],
});
