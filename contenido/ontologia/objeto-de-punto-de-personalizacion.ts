import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-de-punto-de-personalizacion',
  nombre: 'objeto de punto de personalización',
  ingles: 'customization point object',
  variantes: ['CPO', 'objetos de punto de personalización'],
  necesidad:
    'Un algoritmo quiere usar la versión que el dueño del tipo haya escrito de una operación, y la de todos si no hay ninguna, sin que quien lo llama tenga que acordarse de cómo se pide.',
  definicion:
    'Un [[objeto-funcion|objeto función]] de la biblioteca que se usa como si fuera una función, y que por dentro busca la versión de cada tipo, comprueba que cumple lo que se le pide y la llama. `std::ranges::swap` y `std::ranges::begin` lo son.',
  frontera:
    'Las funciones de `std::ranges` que hacen algoritmos, como `std::ranges::sort`, tampoco dejan que se busque por los argumentos, y no son puntos de personalización. A `sort` nadie le escribe una versión para su tipo.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No tiene objetos que se puedan llamar.' },
    cpp: { como: 'Un objeto `constexpr` con `operator()`.', codigo: 'std::ranges::swap(a, b);' },
    java: { noExiste: 'Se hace con una interfaz que el tipo implementa.' },
    python: {
      como: '`len(x)` y las demás funciones de fábrica que llaman a un método con nombre reservado, como `x.__len__()`.',
    },
    rust: { noExiste: 'Se hace con un rasgo que el tipo implementa.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'objeto-funcion',
      vinculo: 'es-un',
      explicacion: 'Es un objeto con `operator()`, que no guarda nada.',
    },
    {
      termino: 'busqueda-dependiente-de-argumentos',
      vinculo: 'se-implementa-con',
      explicacion: 'Es como encuentra por dentro la versión de cada tipo.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§16.3.3.3.5' }],
});
