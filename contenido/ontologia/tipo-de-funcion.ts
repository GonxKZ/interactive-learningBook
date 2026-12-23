import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-de-funcion',
  nombre: 'tipo de función',
  ingles: 'function type',
  variantes: ['tipo de una función', 'tipos de función', 'firma'],
  necesidad:
    'Una tabla guarda funciones y hay que decir cuáles caben. No basta con que tengan los mismos parámetros, porque una puede devolver otra cosa o lanzar excepciones.',
  definicion:
    'Lo que recibe una función, lo que devuelve y, en C++, si es `const`, si lleva `&` o `&&` y si ha prometido no lanzar. Se escribe como una declaración sin nombre, `int(int, int)`.',
  frontera:
    'No entran los nombres de los parámetros, los argumentos por defecto, los atributos, `static` ni `inline`. Una función no es un valor, y lo que se guarda en una variable es un puntero a ella.',
  falsosAmigos: [
    {
      palabra: 'signature',
      idioma: 'en',
      aclaracion:
        'En la norma de C++ la *signature* es lo que distingue una función de otra, y lleva el nombre y el espacio donde está. En una función corriente no cuenta lo que devuelve.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo que devuelve y los tipos de los parámetros. Hasta C17 podía faltar lo segundo.',
      codigo: 'int (*accion)(int, int);',
    },
    cpp: { como: 'Desde C++17 también cuenta `noexcept`.', codigo: 'using Accion = int(int, int) noexcept;' },
    java: {
      como: 'Las funciones no tienen un tipo propio. Se usa una interfaz con un solo método, y la lambda toma el tipo de la que haga falta.',
      codigo: 'IntBinaryOperator suma = (a, b) -> a + b;',
    },
    python: {
      como: 'Todas son del tipo `function`. Lo que reciben y devuelven se puede anotar, y lo comprueban otras herramientas.',
      codigo: 'Callable[[int, int], int]',
    },
    rust: {
      como: 'Cada función tiene un tipo único y se convierte en uno de puntero, `fn(i32, i32) -> i32`.',
      codigo: 'let suma: fn(i32, i32) -> i32 = sumar;',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'es-un',
      explicacion: 'Es el tipo que tiene una función, igual que `int` es el de un número.',
    },
    {
      termino: 'puntero-a-funcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'El puntero es una variable que guarda la dirección. Este es el tipo de lo que hay al otro lado.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.4.6, párrs. 5 y 12' }],
});
