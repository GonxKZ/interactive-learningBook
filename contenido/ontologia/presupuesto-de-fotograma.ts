import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'presupuesto-de-fotograma',
  nombre: 'presupuesto de fotograma',
  ingles: 'frame budget',
  variantes: ['presupuesto del fotograma', 'frame time budget'],
  necesidad:
    'Antes de elegir cómo se va a dibujar algo hace falta saber si alguna manera cabe en el tiempo que hay.',
  definicion:
    'El tiempo que hay entre una imagen y la siguiente, contado en lo que se gasta: ciclos del procesador, accesos a la memoria de vídeo o bytes. A 60 imágenes por segundo son 16,7 ms, que en un procesador de 20 MHz equivalen a 333 333 ciclos.',
  frontera:
    'Es un límite, y no una media. Un fotograma que se pasa por muy poco pierde la imagen entera y sale en la siguiente, aunque el anterior haya acabado con la mitad del tiempo sin gastar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'se-distingue-de',
      explicacion:
        'El presupuesto dice cuánto trabajo cabe por imagen. La latencia es lo que tarda en verse una orden, y pueden ser varios fotogramas.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
      lugar: 'cap. 23, «Page Flipping»',
    },
    { recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete', lugar: 'cap. 49' },
  ],
});
