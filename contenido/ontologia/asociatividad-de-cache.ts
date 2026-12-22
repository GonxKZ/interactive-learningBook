import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asociatividad-de-cache',
  nombre: 'asociatividad',
  ingles: 'associativity',
  variantes: [
    'asociativa por conjuntos',
    'asociatividad de una caché',
    'set-associative',
    'número de vías',
    'totalmente asociativa',
    'fully associative',
    'correspondencia directa',
    'direct-mapped',
  ],
  necesidad:
    'Dos cachés del mismo tamaño pueden fallar de manera muy distinta según en cuántos sitios puede estar cada línea. Hace falta un número para compararlas.',
  definicion:
    'Cuántos sitios distintos, llamados vías, tiene una [[linea-de-cache|línea]] para elegir dentro del conjunto que le toca por su dirección.',
  frontera:
    'Con una vía se llama correspondencia directa. Con un solo conjunto, totalmente asociativa. Más vías quitan fallos de conflicto, y con una mala regla de reemplazo pueden añadir alguno. La asociatividad tampoco dice cuántas vías se leen en cada acceso. El Zen 4 predice cuál es la buena y suele leer una.',
  falsosAmigos: [
    {
      palabra: 'propiedad asociativa',
      idioma: 'es',
      aclaracion:
        'La de la suma, que permite cambiar los paréntesis de sitio. No tiene ninguna relación. Aquí «asociativa» viene de *memoria asociativa*, la que se busca por contenido.',
    },
    {
      palabra: 'vía',
      idioma: 'es',
      aclaracion:
        'Suena a camino, y aquí es un hueco, uno de los ocho en los que puede estar guardada la línea.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'parte-de',
      explicacion:
        'Es una de las tres medidas de una caché, junto con su tamaño y el de la línea. Con las tres sale el número de conjuntos.',
    },
    {
      termino: 'fallo-de-conflicto',
      vinculo: 'se-distingue-de',
      explicacion:
        'La asociatividad se elige al diseñar la caché. Los conflictos son lo que pasa cuando se queda corta.',
    },
  ],
  citas: [
    {
      recurso: 'hill-smith-1989-cache-associativity',
      lugar: 'p. 1612',
    },
    {
      recurso: 'mutlu-eth-2022-lec23-caches',
      lugar: 'pp. 79 y 82',
    },
    {
      recurso: 'amd-2023-sog-zen4-57647',
      lugar: '§2.6.2, p. 17',
    },
  ],
});
