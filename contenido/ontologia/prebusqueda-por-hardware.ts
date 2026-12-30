import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prebusqueda-por-hardware',
  nombre: 'prebúsqueda por hardware',
  ingles: 'hardware prefetching',
  variantes: ['prebúsqueda del procesador', 'hardware prefetching', 'hardware prefetcher'],
  necesidad:
    'El procesador tarda cientos de ciclos en traer una línea de la memoria, y muchos programas las piden en un orden que se repite.',
  definicion:
    '[[prebusqueda|Prebúsqueda]] que hacen unos circuitos del núcleo sin que el programa lo pida. Miran los accesos que pasan y, si reconocen un patrón, traen las líneas que vendrían después.',
  frontera:
    'Reconoce líneas seguidas, distancias fijas y poco más. No puede adivinar una dirección que está escrita dentro de la línea que falta, como al seguir una lista barajada.',
  falsosAmigos: [
    {
      palabra: 'fetch',
      idioma: 'en',
      aclaracion:
        'En *instruction fetch* se traen instrucciones para ejecutarlas. Aquí se traen datos, y puede que nadie los use.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'prebusqueda',
      vinculo: 'es-un',
      explicacion: 'La otra es la que pide el programa con una instrucción.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion: 'Lo que trae son líneas enteras.',
    },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.12.1, p. 41' },
    { recurso: 'slotin-2022-alg-06_prefetching', lugar: 'Hardware Prefetching' },
  ],
});
