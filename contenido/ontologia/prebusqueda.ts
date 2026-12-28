import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prebusqueda',
  nombre: 'prebúsqueda',
  ingles: 'prefetching',
  variantes: ['prefetching', 'prefetch', 'prebuscador', 'prebuscadores', 'prefetcher'],
  necesidad:
    'Una línea que viene de la memoria tarda cientos de ciclos. Si se pide cuando el programa la necesita, ya es tarde.',
  definicion:
    'Traer una línea a la [[cache|caché]] antes de que el programa la pida, porque los accesos anteriores hacen pensar que la va a pedir.',
  frontera:
    'La hacen unos circuitos del núcleo, sin que el programa lo sepa, o el propio programa con instrucciones que solo piden la línea. En los dos casos es una apuesta. Si falla, el resultado es correcto y se ha gastado un viaje.',
  falsosAmigos: [
    {
      palabra: 'fetch',
      idioma: 'en',
      aclaracion:
        'En *prefetch* es ir a por algo y traerlo. No tiene que ver con buscar en una lista, como podría hacer pensar «búsqueda».',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'localidad',
      vinculo: 'presupone',
      explicacion:
        'Acierta cuando los accesos siguen un patrón, y el más corriente es ir a la línea de al lado.',
    },
    {
      termino: 'fallo-de-cache',
      vinculo: 'presupone',
      explicacion: 'Sirve para que el fallo haya terminado, o vaya por la mitad, cuando llegue el acceso.',
    },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.12.1, p. 41' },
    { recurso: 'slotin-2022-alg-06_prefetching', lugar: 'Hardware Prefetching' },
  ],
});
