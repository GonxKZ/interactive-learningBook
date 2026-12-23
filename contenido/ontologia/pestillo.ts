import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pestillo',
  nombre: 'pestillo',
  ingles: 'latch',
  variantes: [],
  necesidad:
    'Mientras un hilo parte una página en dos hay un momento en que está a medias. Otro que la lea justo entonces no encuentra lo que busca.',
  definicion:
    'Lo que coge un hilo para que nadie toque una estructura interna mientras la usa, por ejemplo una página de un índice. Dura lo que la operación. Suele haber dos modos, uno para leer, que admite a varios, y otro para escribir, que no admite a nadie más.',
  frontera:
    'No lo coge una transacción, y no hay que poder deshacer lo que se hizo con él. Tampoco hay nadie que detecte si dos hilos se esperan para siempre. Lo tiene que evitar quien escribe el programa.',
  falsosAmigos: [
    {
      palabra: 'latch',
      idioma: 'en',
      aclaracion:
        'En electrónica es el circuito que guarda un bit. Y en C++, `std::latch` es una cuenta atrás que varios hilos esperan.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cerrojo',
      vinculo: 'se-distingue-de',
      explicacion:
        'En una base de datos el cerrojo protege filas de otras transacciones y se tiene hasta que acaban. En los demás programas, lo que aquí es un pestillo se llama cerrojo.',
    },
    {
      termino: 'latch',
      vinculo: 'se-distingue-de',
      explicacion: 'Se escriben igual en inglés. Aquel es un circuito.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_10_indexconcurrency', lugar: 'pp. 1-3' },
    { recurso: '16_gui_2024_cmu_15445_06_bufferpool', lugar: 'p. 3' },
  ],
});
