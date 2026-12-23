import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estructura-autorreferencial',
  nombre: 'estructura autorreferencial',
  ingles: 'self-referential struct',
  variantes: [
    'estructuras autorreferenciales',
    'autorreferencial',
    'autorreferenciales',
    'self-referential',
    'self-referential struct',
  ],
  necesidad:
    'Una función que se para a la mitad guarda sus variables en un valor. Si una de ellas era una referencia a otra, dentro de ese valor hay un puntero a una parte de él.',
  definicion:
    'Un valor que guarda la dirección de una de sus propias partes. Vale mientras esté donde está. Si se copian sus bytes a otro sitio, la dirección sigue siendo la de antes.',
  frontera:
    'Un `Vec` no lo es, aunque guarde un puntero. Sus elementos están fuera, en el montón, y siguen allí cuando el `Vec` cambia de sitio.',
  falsosAmigos: [
    {
      palabra: 'recursiva',
      idioma: 'es',
      aclaracion:
        'Un tipo recursivo contiene otros valores del mismo tipo, como el nodo de una lista. Este contiene la dirección de un trozo de sí mismo.',
    },
  ],
  lenguajes: {
    c: { como: 'Un `struct` con un puntero a uno de sus campos. Copiarlo con `=` lo estropea.' },
    cpp: {
      como: 'El `std::string` de GCC lo es cuando el texto es corto, y su constructor de movimiento lo arregla.',
    },
    java: { noExiste: 'Una referencia apunta a un objeto entero.' },
    python: {
      noExiste: 'Un objeto puede guardarse a sí mismo, pero se guarda una referencia al objeto entero.',
    },
    rust: { como: 'Con punteros crudos y `unsafe`, o los que hace el compilador con las funciones `async`.' },
    cuda: { como: 'Como en C++, y copiarla a la tarjeta con `cudaMemcpy` deja la dirección de la CPU.' },
  },
  vecinos: [
    {
      termino: 'anclaje',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una es la forma del valor. La otra, el compromiso de no moverlo que Rust pide para usarlo.',
    },
    {
      termino: 'corutina-sin-pila',
      vinculo: 'parte-de',
      explicacion:
        'Es la forma que toma el estado de una corutina parada en cuanto una variable suya apunta a otra.',
    },
  ],
  citas: [{ recurso: '10-2026-rust-std-pin', lugar: '«A self-referential struct»' }],
});
