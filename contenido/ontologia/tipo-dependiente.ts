import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-dependiente',
  nombre: 'tipo dependiente',
  ingles: 'dependent type',
  variantes: ['tipos dependientes'],
  necesidad:
    'Pedir el primer elemento de una lista vacía es un error. Si el tipo dijera cuántos elementos hay, el compilador lo vería.',
  definicion:
    'Un tipo en el que aparece un valor, y que puede ser otro si ese valor cambia. «Lista de `n` elementos» es uno, con `n` calculado por el programa.',
  frontera:
    '`std::array<int, 3>` también lleva un número dentro, y se queda a medio camino. El 3 tiene que conocerse al compilar.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Un array de tamaño variable, `int v[n]`, tiene un tipo que depende de `n`, y nadie comprueba los índices.',
    },
    cpp: { como: 'Solo con valores que se conozcan al compilar.', codigo: 'std::array<int, 3> v;' },
    java: { noExiste: 'El tamaño de un array no es parte de su tipo.' },
    python: { noExiste: 'Las anotaciones no cuentan elementos.' },
    rust: { como: 'Solo con constantes.', codigo: '[i32; 3]' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [{ termino: 'tipo', vinculo: 'es-un', explicacion: 'Uno que habla de valores.' }],
  citas: [
    { recurso: '08-book-2019-chlipala-cpdt', lugar: '§8.1' },
    { recurso: '08-paper-1980-martin-lof-dependent-types', lugar: 'págs. 26 y 39' },
  ],
});
