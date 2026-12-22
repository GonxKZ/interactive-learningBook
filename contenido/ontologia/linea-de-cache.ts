import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'linea-de-cache',
  nombre: 'línea de caché',
  ingles: 'cache line',
  variantes: ['cache line', 'bloque de caché', 'cache block', 'líneas de caché'],
  necesidad:
    'Si la caché copiara solo los bytes que se piden, no ganaría nada con quien recorre un array. Hay que decir cuánto se copia de una vez.',
  definicion:
    'Trozo de memoria de tamaño fijo, 64 bytes en los procesadores x86-64 de hoy, que la caché copia, guarda y devuelve siempre entero. Empieza en una dirección múltiplo de su tamaño.',
  frontera:
    'Se usa la misma palabra para dos cosas, el trozo de memoria y el hueco de la caché donde se guarda su copia. Y 64 no es una ley, porque los ha habido con líneas de 32. Dos datos sin relación pueden compartir línea, y entonces lo que un núcleo hace con uno le afecta al otro.',
  falsosAmigos: [
    {
      palabra: 'línea',
      idioma: 'es',
      aclaracion:
        'No es una línea del programa ni una fila de una matriz. Una fila de 500 enteros ocupa unas 31 líneas.',
    },
    {
      palabra: 'bloque',
      idioma: 'es',
      aclaracion:
        'Hill y Smith, como muchos libros, llaman *block* a la línea. En este libro un bloque es otra cosa, según el capítulo: un trozo de programa entre llaves, un trozo de matriz o uno de disco.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'parte-de',
      explicacion: 'Una caché es una colección de líneas con sus etiquetas.',
    },
    {
      termino: 'localidad',
      vinculo: 'presupone',
      explicacion: 'Traer 64 bytes por haber pedido 4 solo compensa si los otros 60 se van a usar pronto.',
    },
  ],
  citas: [
    {
      recurso: 'amd-2023-sog-zen4-57647',
      lugar: '§2.6.2, p. 17',
    },
    {
      recurso: 'drepper-2007-memory',
      lugar: '§3.2, p. 15',
    },
    {
      recurso: 'ostrovsky-2010-gallery-cache-effects',
      lugar: 'ejemplo 2',
    },
  ],
});
