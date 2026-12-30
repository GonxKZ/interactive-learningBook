import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especificador-auto',
  nombre: 'especificador auto',
  ingles: 'auto type-specifier, placeholder type',
  variantes: ['especificadores auto', 'placeholder'],
  necesidad:
    'El tipo de un iterador de `std::map<std::string, int>` ocupa media línea, y el compilador ya lo sabe porque lo da `begin()`. Escribirlo es copiar algo que está a la derecha del `=`, y copiarlo mal a veces compila.',
  definicion:
    'La palabra `auto` en el sitio de un tipo. El compilador pone ahí el que sale del valor inicial, con las reglas con las que una [[plantilla]] de función saca los suyos de los argumentos.',
  frontera:
    'La variable tiene un tipo desde que se declara y no cambia nunca. Lo que ha cambiado es quién lo escribe.',
  falsosAmigos: [
    {
      palabra: 'automático',
      idioma: 'es',
      aclaracion:
        'En C, `auto` decía que una variable local dura lo que su bloque. A eso se le sigue llamando almacenamiento automático, y no tiene que ver con deducir tipos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Desde C23, para una variable con su `=`. La norma no asegura que valga `auto*`, y no hay referencias.',
      codigo: 'auto x = 1.5;',
    },
    cpp: {
      como: 'En variables, en lo que devuelve una función y, desde C++20, en sus parámetros. Admite `const`, `*`, `&` y `&&` alrededor.',
      codigo: 'auto const& nota = notas[0];',
    },
    java: {
      como: 'Se escribe `var`, y vale en variables locales y en los parámetros de una lambda.',
      codigo: 'var notas = new ArrayList<Integer>();',
    },
    python: { noExiste: 'Las variables no tienen tipo. Lo tienen los objetos.' },
    rust: {
      como: 'Basta con no escribir el tipo. Mira también cómo se usa la variable más abajo.',
      codigo: 'let nota = 7;',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'inferencia-de-tipos',
      vinculo: 'es-un',
      explicacion: 'Es la que hace C++ con una variable, y solo mira el valor inicial.',
    },
    {
      termino: 'especificador-de-declaracion',
      vinculo: 'es-un',
      explicacion: 'Ocupa el sitio del tipo base, así que alrededor cabe lo mismo que alrededor de `int`.',
    },
  ],
  citas: [
    { recurso: '08-spec-2026-eel-dcl-spec-auto', lugar: 'dcl.spec.auto.general, párrs. 1 y 5' },
    { recurso: '08-spec-2026-eel-dcl-spec-auto', lugar: 'dcl.type.auto.deduct, párr. 3' },
  ],
});
