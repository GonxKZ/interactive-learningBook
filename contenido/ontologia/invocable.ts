import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invocable',
  nombre: 'invocable',
  ingles: 'invocable',
  variantes: ['invocables', 'se puede invocar'],
  necesidad:
    'Una función, una lambda, un objeto con `operator()` y un puntero a miembro sirven para lo mismo, y cada uno se llama de una manera.',
  definicion:
    'Todo lo que se puede llamar con [[regla-invoke|INVOKE]] y unos argumentos dados. Lo son las funciones, los punteros a función, los [[objeto-funcion|objetos función]] y los [[puntero-a-miembro|punteros a miembro]].',
  frontera:
    'Depende de con qué se llame. Una función que pide un `int&` es invocable con una variable y no lo es con un 7.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Se pueden llamar las funciones y los punteros a función, y nada más.' },
    cpp: {
      como: 'Se pregunta con el concepto `std::invocable` o con `std::is_invocable_v`.',
      codigo: 'static_assert(std::invocable<decltype(f), int>);',
    },
    java: {
      como: 'Un objeto de una interfaz con un solo método por escribir, como `Function<T, R>`. `Persona::edad` da uno.',
    },
    python: {
      como: 'Cualquier objeto cuya clase tenga `__call__`. `callable(x)` lo pregunta sin mirar los argumentos.',
    },
    rust: { como: 'Lo que cumple `Fn`, `FnMut` o `FnOnce`.', codigo: 'fn usar<F: Fn(i32) -> i32>(f: F) {}' },
    cuda: { como: 'Como en C++, si lo que se llama está marcado para la tarjeta gráfica.' },
  },
  vecinos: [
    { termino: 'regla-invoke', vinculo: 'presupone', explicacion: 'Es la que dice cómo se hace la llamada.' },
    {
      termino: 'objeto-funcion',
      vinculo: 'se-distingue-de',
      explicacion: 'Un objeto función es una de las cosas que se pueden invocar.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§18.7.2 y §22.10.3' }],
});
