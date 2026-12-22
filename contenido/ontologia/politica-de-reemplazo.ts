import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'politica-de-reemplazo',
  nombre: 'política de reemplazo',
  ingles: 'replacement policy',
  variantes: ['replacement policy', 'LRU', 'regla de reemplazo'],
  necesidad:
    'Al traer una línea a un conjunto lleno hay que tirar otra. Con las mismas direcciones y la misma caché, elegir bien o mal puede ser la diferencia entre acertar siempre y no acertar nunca.',
  definicion:
    'Regla con la que una caché elige qué línea del conjunto saca para hacer sitio a la que llega. LRU, la más conocida, saca la que lleva más tiempo sin usarse.',
  frontera:
    'La que llega no siempre ocupa el sitio de la peor. Si hay una vía vacía se usa esa, y algunas cachés deciden no guardar ciertas líneas. Los fabricantes no suelen publicar la regla exacta. AMD dice que la L1 de instrucciones del Zen 4 usa LRU y de la L1 de datos no dice nada.',
  falsosAmigos: [
    {
      palabra: 'reemplazo de páginas',
      idioma: 'es',
      aclaracion:
        'Es el mismo problema con páginas de memoria en lugar de líneas. Lo resuelve el sistema operativo, que tiene mucho más tiempo para pensárselo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'asociatividad-de-cache',
      vinculo: 'presupone',
      explicacion: 'Con una sola vía no hay nada que elegir.',
    },
    {
      termino: 'localidad',
      vinculo: 'presupone',
      explicacion:
        'LRU apuesta por la localidad temporal, y se equivoca del todo con un recorrido circular que no cabe.',
    },
  ],
  citas: [
    {
      recurso: 'mutlu-eth-2022-lec23-caches',
      lugar: 'pp. 84 y 108 a 111',
    },
    {
      recurso: 'amd-2023-sog-zen4-57647',
      lugar: '§2.6.1, p. 17',
    },
  ],
});
