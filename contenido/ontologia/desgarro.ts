import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desgarro',
  nombre: 'desgarro',
  ingles: 'tearing',
  variantes: ['tearing', 'imagen partida'],
  necesidad:
    'La pantalla enseña de vez en cuando una línea horizontal en la que las cosas se quiebran, y en la memoria no hay nada roto.',
  definicion:
    'Lo que se ve cuando la imagen cambia mientras la tarjeta de vídeo la está leyendo. La parte de arriba es de una imagen y la de abajo es de otra.',
  frontera:
    'Dura un fotograma, y el corte cae donde estuviera la lectura en ese momento. El parpadeo es otra cosa, porque ahí lo que se ve son imágenes a medio dibujar, con el fondo puesto y las figuras todavía no.',
  falsosAmigos: [
    {
      palabra: 'cizalla',
      idioma: 'es',
      aclaracion:
        'Es el nombre que le doy aquí al *shearing* de Abrash, un desgarro pequeño, dentro de uno solo de los rectángulos que se copian.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bufer-de-fotograma',
      vinculo: 'presupone',
      explicacion: 'Hace falta que el que lee y el que escribe usen la misma memoria sin ponerse de acuerdo.',
    },
  ],
  citas: [
    { recurso: '15_lib_2014_nystrom_gpp_double_buffer', lugar: '«How computer graphics work (briefly)»' },
    { recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete', lugar: 'cap. 45' },
  ],
});
