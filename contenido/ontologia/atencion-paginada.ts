import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'atencion-paginada',
  nombre: 'atención paginada',
  ingles: 'PagedAttention',
  variantes: ['PagedAttention'],
  necesidad:
    'Nadie sabe cuánto va a ocupar la caché de una petición hasta que acaba. Si se reserva el máximo, la mayor parte se queda vacía.',
  definicion:
    'La atención sobre una caché de claves y valores cortada en bloques de unas pocas posiciones, que pueden estar en cualquier sitio de la memoria. Una tabla por petición dice dónde está cada bloque.',
  frontera:
    'La traducción la hace el kernel, con una lectura más. Los bloques están en la memoria de la GPU, y solo salen a la de la CPU cuando no queda sitio.',
  falsosAmigos: [
    {
      palabra: 'paginada',
      idioma: 'es',
      aclaracion:
        'Las páginas del sistema operativo las traduce el procesador. Aquí la tabla es un array corriente, y la mira el programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache-de-claves-y-valores',
      vinculo: 'presupone',
      explicacion: 'Es lo que está cortado en bloques.',
    },
    {
      termino: 'tabla-de-paginas',
      vinculo: 'se-distingue-de',
      explicacion: 'La idea es la misma. Esta no la conoce el hardware, y sus bloques no llevan permisos.',
    },
  ],
  citas: [{ recurso: '17-2023-kwon-pagedattention-vllm-sosp', lugar: '§4' }],
});
