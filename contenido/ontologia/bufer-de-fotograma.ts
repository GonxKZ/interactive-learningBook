import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bufer-de-fotograma',
  nombre: 'búfer de fotograma',
  ingles: 'framebuffer',
  variantes: ['framebuffer', 'memoria de imagen'],
  necesidad:
    'Un monitor hay que alimentarlo sin descanso, sesenta o setenta veces por segundo, y un programa no puede pasarse la vida mandándole puntos.',
  definicion:
    'Trozo de memoria que guarda la imagen entera, con un valor por píxel. La tarjeta de vídeo lo lee de arriba abajo, una vez por fotograma y a ritmo fijo, y el programa cambia la imagen escribiendo en él.',
  frontera:
    'La tarjeta lo lee aunque el programa esté a medio escribir. Lo que hay en él no siempre es un color, porque puede ser un número que todavía hay que buscar en una paleta.',
  falsosAmigos: [
    {
      palabra: 'buffer',
      idioma: 'en',
      aclaracion:
        'En inglés, un *buffer* cualquiera es un sitio de paso entre dos que van a ritmos distintos. Este es de paso solo a medias, porque se lee entero una y otra vez aunque nadie lo haya tocado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mmio',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los dos están en direcciones que no llevan a la memoria corriente. En un registro, escribir da una orden. En el búfer de fotograma, deja un dato que otro leerá luego.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
      lugar: 'cap. 23, «Smooth Panning»',
    },
    { recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete', lugar: 'cap. 31' },
  ],
});
