import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'color-indexado',
  nombre: 'color indexado',
  ingles: 'indexed color',
  variantes: ['paleta', 'modo de 256 colores', 'paletted color'],
  necesidad:
    'Con tres bytes por píxel, una pantalla de 320 × 200 no cabe en la ventana de 64 KiB por la que un PC ve la memoria de vídeo, y hay que escribir el triple.',
  definicion:
    'Manera de guardar una imagen en la que cada píxel es el número de una casilla de una tabla de colores. La tabla, que se llama paleta, está aparte, y el color sale de ella en el momento de mandar la señal al monitor.',
  frontera:
    'La misma imagen con otra paleta es otra imagen. El límite está en cuántos colores se ven a la vez, 256 con un byte. Elegir cada uno entre muchos es cosa de la paleta.',
  falsosAmigos: [
    {
      palabra: 'paleta',
      idioma: 'es',
      aclaracion:
        'La de un pintor lleva las pinturas que ya ha sacado del tubo. Esta es una tabla numerada, y si se cambia una casilla cambian a la vez todos los píxeles que llevan su número.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bufer-de-fotograma',
      vinculo: 'presupone',
      explicacion: 'Los números se guardan en el búfer de fotograma. La tabla está en otra parte.',
    },
  ],
  citas: [
    { recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete', lugar: 'cap. 33, «The DAC»' },
  ],
});
