import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fragmentacion',
  nombre: 'fragmentación',
  ingles: 'fragmentation',
  variantes: [
    'fragmentation',
    'fragmentación interna',
    'fragmentación externa',
    'fragmentada',
    'fragmentado',
  ],
  necesidad:
    'Un programa tiene 32 704 bytes libres y no consigue 100. Hace falta un nombre para la memoria que está libre y no sirve.',
  definicion:
    'Memoria que nadie usa y que no se puede aprovechar por cómo ha quedado repartida. Es interna si se pierde dentro de un bloque entregado, porque mide más de lo que se pidió, y externa si está en huecos sueltos demasiado pequeños para lo que se pide.',
  frontera:
    'Depende de lo que se vaya a pedir. Los mismos huecos no sobran si las siguientes peticiones caben en ellos. Una fuga es otra cosa. Allí la memoria sigue ocupada porque nadie la ha liberado, y aquí está liberada.',
  falsosAmigos: [
    {
      palabra: 'fragmentación del disco',
      idioma: 'es',
      aclaracion:
        'En un disco, un archivo partido en trozos se sigue pudiendo leer entero, aunque más despacio. Un bloque de memoria no se puede partir, y si no hay un hueco seguido de su tamaño, la petición fracasa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'asignador',
      vinculo: 'presupone',
      explicacion: 'Sale de cómo reparte el asignador y del orden en que el programa pide y libera.',
    },
  ],
  citas: [
    { recurso: '04-paper-1995-wilson-alloc-1995', lugar: 'págs. 8 y 9' },
    { recurso: '03-libro-2023-ostep-17-vm-freespace', lugar: 'pág. 1' },
  ],
});
