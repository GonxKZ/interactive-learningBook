import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'herencia-virtual',
  nombre: 'herencia virtual',
  ingles: 'virtual inheritance',
  variantes: [
    'base virtual',
    'bases virtuales',
    'clase base virtual',
    'virtual inheritance',
    'virtual base class',
  ],
  necesidad:
    'Un nodo tiene un número y un observador tiene otro. Una celda, que es las dos cosas, acaba con dos números.',
  definicion:
    'Herencia en la que todas las clases que piden una base con `virtual` comparten un solo subobjeto de ella dentro del objeto completo.',
  frontera:
    'Solo comparten las que la hayan pedido así. Si una se olvida del `virtual`, vuelve a haber dos copias.',
  falsosAmigos: [
    {
      palabra: 'función virtual',
      idioma: 'es',
      aclaracion: 'Es la que se elige al ejecutar. Comparte la palabra y no la idea.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se haría con un puntero a la parte compartida.' },
    cpp: { como: 'Con `virtual` delante de la base.', codigo: 'struct Nodo : virtual Numerado {};' },
    java: { noExiste: 'No hace falta. De clases con datos solo se puede heredar una vez.' },
    python: { como: 'Es lo que pasa siempre. Una base repetida está una sola vez.' },
    rust: { noExiste: 'No hay herencia de datos.' },
    cuda: {
      como: 'No se admite en las variables que viven en la GPU, porque hace falta un constructor vacío.',
    },
  },
  vecinos: [
    {
      termino: 'herencia-multiple',
      vinculo: 'presupone',
      explicacion: 'Sin varias bases no hay nada que compartir.',
    },
    { termino: 'vtable', vinculo: 'presupone', explicacion: 'Ahí se apunta a qué distancia está la base.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.2, párr. 4 a 6' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.5.2' },
  ],
});
