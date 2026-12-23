import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rectangulos-sucios',
  nombre: 'rectángulos sucios',
  ingles: 'dirty rectangles',
  variantes: ['dirty rectangles', 'animación por rectángulos sucios'],
  necesidad:
    'De un fotograma a otro cambia una parte pequeña de la pantalla, y copiarla entera gasta casi todo el tiempo en llevar lo que ya estaba.',
  definicion:
    'Manera de actualizar una imagen en la que se apunta qué rectángulos se han tocado y solo se copian esos. La imagen se compone en la memoria corriente, y a la de vídeo llega una sola escritura por píxel que cambia.',
  frontera:
    'Deja de compensar cuando los rectángulos cubren casi toda la pantalla, o cuando se desplaza el fondo entero. Y como la tarjeta puede leer un rectángulo a medio copiar, no garantiza una imagen entera.',
  falsosAmigos: [
    {
      palabra: 'sucio',
      idioma: 'es',
      aclaracion:
        'No está mal ni estropeado. Se dice de la copia que se ha quedado vieja, igual que en una caché.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'doble-bufer',
      vinculo: 'alternativa-a',
      explicacion:
        'El cambio de página da imágenes enteras y obliga a esperar. Los rectángulos sucios no esperan a nadie y a veces enseñan uno a medias.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
      lugar: 'cap. 45, «Dirty-Rectangle Animation»',
    },
  ],
});
