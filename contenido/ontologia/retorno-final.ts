import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'retorno-final',
  nombre: 'retorno final',
  ingles: 'trailing return type',
  variantes: ['tipo de retorno final', 'retornos finales', 'trailing return type'],
  necesidad:
    'El tipo que devuelve la función se escribe antes que los parámetros. Si depende de ellos, todavía no se han presentado y no se pueden nombrar.',
  definicion:
    'Escribir lo que devuelve una función detrás de sus parámetros, con una flecha. Delante va `auto`, `auto f(int n) -> int`.',
  frontera:
    'El `auto` de delante no deduce nada, solo ocupa el sitio. Si falta la flecha, sí deduce, y entonces hay que tener el cuerpo a la vista para poder llamarla.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Lo que devuelve va siempre delante.' },
    cpp: {
      como: 'Desde C++11. En las lambdas es la única manera de escribirlo.',
      codigo: 'auto sumar(int a, int b) -> int;',
    },
    java: { noExiste: 'Lo que devuelve va siempre delante.' },
    python: { como: 'Es la única forma de anotarlo.', codigo: 'def sumar(a: int, b: int) -> int: ...' },
    rust: {
      como: 'Es la única forma. Si falta, no devuelve nada.',
      codigo: 'fn sumar(a: i32, b: i32) -> i32 { a + b }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'declaracion',
      vinculo: 'parte-de',
      explicacion: 'Es el último trozo de la declaración de una función, antes de `requires` y del cuerpo.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.4.6, párr. 2' }],
});
