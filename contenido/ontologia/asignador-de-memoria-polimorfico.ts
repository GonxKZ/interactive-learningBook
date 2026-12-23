import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asignador-de-memoria-polimorfico',
  nombre: 'asignador de memoria polimórfico',
  ingles: 'polymorphic allocator',
  variantes: ['asignadores de memoria polimórficos', 'asignador polimórfico', '`std::pmr`'],
  necesidad:
    'Se quiere que un vector use una zona de memoria propia, y con un asignador corriente su tipo cambia y ya no cabe en las funciones que piden un `std::vector<int>`.',
  definicion:
    'Un asignador de memoria que lleva dentro un puntero al objeto que da la memoria. Dos contenedores con orígenes distintos son del mismo tipo.',
  frontera:
    'El tipo de `std::pmr::vector<int>` sigue siendo distinto del de `std::vector<int>`. Lo que ya no cambia es el tipo entre un `std::pmr::vector<int>` y otro.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Se pasa a mano un puntero a la función que pide memoria.' },
    cpp: {
      como: 'Los contenedores de `std::pmr`, desde C++17.',
      codigo: 'std::pmr::vector<int> v(&recurso);',
    },
    java: { noExiste: 'La memoria la reparte la máquina virtual.' },
    python: { noExiste: 'La memoria la reparte el intérprete.' },
    rust: {
      noExiste: 'Lo corriente es elegir un asignador para todo el programa, con `#[global_allocator]`.',
    },
    cuda: { noExiste: 'No hay contenedores estándar dentro de un kernel.' },
  },
  vecinos: [{ termino: 'contenedor', vinculo: 'presupone', explicacion: 'Es de donde saca su memoria.' }],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.4.3.1, párr. 1' }],
});
