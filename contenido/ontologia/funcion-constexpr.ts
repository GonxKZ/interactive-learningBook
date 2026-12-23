import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-constexpr',
  nombre: 'función constexpr',
  ingles: 'constexpr function',
  variantes: ['funciones constexpr'],
  necesidad:
    'Una tabla de cuadrados se rellena con una función de una línea. Si el tamaño de un array depende de esa función, hace falta que el compilador también pueda llamarla.',
  definicion:
    'Una función que se puede llamar dentro de una [[expresion-constante|expresión constante]]. También vale para llamarla mientras el programa corre, con cualquier dato.',
  frontera:
    'La palabra es un permiso. No dice que se vaya a calcular al compilar, y en `int n = f(10);` puede llamarse al ejecutar.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'C23 tiene `constexpr` para las variables, y no para las funciones.' },
    cpp: {
      como: 'Con `constexpr` delante. También va siempre `inline`.',
      codigo: 'constexpr int cuadrado(int n) { return n * n; }',
    },
    java: { noExiste: 'Una llamada nunca es una expresión constante.' },
    python: { noExiste: 'No hay ningún momento anterior a la ejecución en el que llamarla.' },
    rust: {
      como: 'Se llaman `const fn`, y admiten menos cosas que una función corriente.',
      codigo: 'const fn cuadrado(n: usize) -> usize { n * n }',
    },
    cuda: {
      como: 'Como en C++. Con una opción de `nvcc`, una `constexpr` se puede llamar desde la GPU sin ponerle `__device__`.',
    },
  },
  vecinos: [
    { termino: 'funcion', vinculo: 'es-un', explicacion: 'Es una función con un permiso más.' },
    {
      termino: 'funcion-inline',
      vinculo: 'es-un',
      explicacion: 'La norma la hace `inline` sin que se escriba.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.2.6, párrs. 1 y 4' }],
});
