import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'blit',
  nombre: 'blit',
  ingles: 'blit',
  variantes: ['bit blit', 'BitBlt', 'copia de un rectángulo'],
  necesidad:
    'Mover una nave, reponer un fondo y poner una letra son la misma operación, y se hace miles de veces por segundo.',
  definicion:
    'Copia de un rectángulo de píxeles de un sitio a otro, fila a fila. Puede combinar lo que copia con lo que había, por ejemplo saltándose los píxeles que la máscara deja fuera.',
  frontera:
    'Copia píxeles que ya existen. Si para saber de qué color es cada uno hay que hacer una cuenta, eso ya es dibujar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bufer-de-fotograma',
      vinculo: 'presupone',
      explicacion:
        'El destino, y muchas veces también el origen, es un trozo de una imagen guardada en memoria.',
    },
  ],
  citas: [{ recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete', lugar: 'cap. 48' }],
});
