import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-asociado',
  nombre: 'tipo asociado',
  ingles: 'associated type',
  variantes: ['tipos asociados', 'associated type', 'associated types'],
  necesidad:
    'Un iterador da elementos de algún tipo. Quien lo usa no quiere tener que decir cuál en cada función, porque lo sabe el propio iterador.',
  definicion:
    'Un tipo que forma parte de un [[rasgo]] y que fija quien lo implementa. `Iterator` tiene uno, `Item`, y un iterador de `u32` escribe `type Item = u32`.',
  frontera:
    'Hay uno por implementación. Si un tipo tiene que poder cumplir el rasgo varias veces, con tipos distintos, lo que hace falta es un parámetro, como en `From<T>`.',
  falsosAmigos: [
    {
      palabra: 'alias',
      idioma: 'es',
      aclaracion:
        '`type Metros = u32;` fuera de un rasgo solo da otro nombre a un tipo. Dentro, es un hueco que rellena cada implementación.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay tipos dentro de tipos que se puedan consultar.' },
    cpp: {
      como: 'Un alias dentro de la clase, como `value_type`, que las plantillas buscan por su nombre.',
      codigo: 'typename std::vector<int>::value_type x = 7;',
    },
    java: { noExiste: 'Se usa un parámetro de tipo, como en `Iterator<E>`.' },
    python: { noExiste: 'Las anotaciones usan parámetros de tipo.' },
    rust: {
      como: 'Se declara en el rasgo y se fija en cada `impl`.',
      codigo: 'impl Iterator for CuentaAtras {\n    type Item = u32;\n    // …\n}',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'rasgo', vinculo: 'parte-de', explicacion: 'Se declara dentro de él.' },
    {
      termino: 'generico',
      vinculo: 'se-distingue-de',
      explicacion: 'Un parámetro lo elige quien usa el rasgo. Un tipo asociado, quien lo implementa.',
    },
  ],
  citas: [{ recurso: '10-2026-the-rust-reference-print', lugar: '«Associated types»' }],
});
