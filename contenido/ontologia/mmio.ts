import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mmio',
  nombre: 'entrada y salida mapeada en memoria',
  ingles: 'memory-mapped I/O',
  variantes: ['MMIO', 'memory-mapped I/O', 'memory mapped I/O'],
  necesidad:
    'El procesador tiene que hablar con circuitos que no son memoria. Se pueden inventar instrucciones para eso o se puede reservar una parte de las direcciones y dejar que las instrucciones de siempre lleguen a ellos.',
  definicion:
    'Manera de conectar un [[periferico|periférico]] al procesador en la que sus registros ocupan direcciones del mismo mapa que la memoria, y se leen y se escriben con las mismas instrucciones.',
  frontera:
    'Comparte el camino con la memoria y no sus costumbres. Los accesos no se pueden guardar en caché, ni quitar, ni repetir, ni cambiar de orden sin pensarlo, porque cada uno hace algo.',
  falsosAmigos: [
    {
      palabra: 'mmap',
      idioma: 'en',
      aclaracion:
        '`mmap` es una llamada al sistema que pone un archivo o memoria nueva en las direcciones de un proceso. Se parecen en el nombre y en que las dos hacen que una dirección lleve a otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-de-periferico',
      vinculo: 'presupone',
      explicacion: 'Lo que se pone en esas direcciones son registros.',
    },
    {
      termino: 'volatile',
      vinculo: 'presupone',
      explicacion:
        'Es lo que se usa en C para decir al compilador que una dirección de estas no se comporta como una variable.',
    },
  ],
  citas: [
    { recurso: 'brown-2016-discovering-stm32', lugar: 'p. 41' },
    { recurso: 'valvano-2014-ebook-c06-ports-mmio', lugar: '§6.3' },
    { recurso: 'corbet-rubini-kroah-hartman-2005-ldd3', lugar: 'cap. 9, p. 235 a 237' },
  ],
});
