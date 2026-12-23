import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-literal',
  nombre: 'tipo literal',
  ingles: 'literal type',
  variantes: ['tipos literales'],
  necesidad:
    'El compilador puede sumar dos enteros. Para que pueda crear un `Punto` hay que saber qué clases es capaz de construir y de destruir él solo.',
  definicion:
    'Un tipo del que se puede crear un objeto mientras se compila. Lo son los números, los punteros, los arrays de ellos y las clases con un destructor `constexpr` que se pueden construir al compilar y cuyos miembros y bases son también tipos literales.',
  frontera:
    'Que el tipo lo sea no quiere decir que cualquier objeto suyo valga. `std::vector` lo es, y un vector con elementos no se puede guardar en una variable `constexpr`.',
  falsosAmigos: [
    {
      palabra: 'literal',
      idioma: 'es',
      aclaracion:
        'Un *literal* es un valor escrito en el programa, como `7` o `"hola"`. Los tipos literales tomaron de ahí el nombre.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hace falta, porque no hay clases con constructor.' },
    cpp: {
      como: 'Desde C++20 puede tener destructor propio, si es `constexpr`.',
      codigo: 'struct Punto { int x, y; };',
    },
    java: { noExiste: 'Las constantes solo pueden ser números y textos.' },
    python: { noExiste: 'No hay evaluación al compilar.' },
    rust: {
      noExiste:
        'No tiene un nombre aparte. Vale cualquier tipo que se pueda construir con funciones `const fn`.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'tipo', vinculo: 'es-un', explicacion: 'Es una propiedad que tienen algunos.' },
    {
      termino: 'evaluacion-constante',
      vinculo: 'presupone',
      explicacion: 'Es lo que hace falta para poder usarlo en una.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.1, párr. 10' }],
});
