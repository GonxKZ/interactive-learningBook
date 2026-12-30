import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-funcion',
  nombre: 'objeto función',
  ingles: 'function object',
  variantes: ['objetos función', 'function object', 'functor', 'objeto que se puede llamar'],
  necesidad:
    'Un algoritmo pide una función que diga qué elementos contar. Una función corriente no puede llevar consigo el límite que se eligió hace un momento.',
  definicion:
    'Objeto de una clase que tiene `operator()`, de modo que se usa como si fuera una función, `f(x)`. Lo que necesita recordar lo guarda en sus miembros.',
  frontera:
    'Un puntero a función también se puede llamar y no es de una clase. La norma llama objeto función a los dos. Aquí se dice de los que tienen `operator()`.',
  falsosAmigos: [
    {
      palabra: 'functor',
      idioma: 'en',
      aclaracion:
        'En C++ se usa como sinónimo. En matemáticas y en lenguajes como Haskell es otra cosa, algo a cuyo contenido se le puede aplicar una función.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se pasa un puntero a función y, aparte, un `void*` con los datos.' },
    cpp: {
      como: 'Con `operator()`. Una lambda es un objeto función cuya clase escribe el compilador.',
      codigo: 'bool operator()(double altura) const { return altura > limite; }',
    },
    java: { como: 'Un objeto de una interfaz con un solo método, como `Predicate`. Las lambdas dan uno.' },
    python: { como: 'Cualquier objeto cuya clase tenga `__call__`.' },
    rust: { como: 'Las clausuras cumplen `Fn`, `FnMut` o `FnOnce`, y se llaman con paréntesis.' },
    cuda: { como: 'Como en C++. Si se va a llamar desde la GPU, su `operator()` se marca `__device__`.' },
  },
  vecinos: [
    {
      termino: 'sobrecarga-de-operadores',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la sobrecarga del operador de llamada.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§12.4.4, párr. 1' }],
});
