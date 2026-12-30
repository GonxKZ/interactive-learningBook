import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'equivalencia-estructural',
  nombre: 'equivalencia estructural',
  ingles: 'structural typing',
  variantes: ['structural typing', 'structural type system', 'structural equivalence', 'tipado estructural'],
  necesidad:
    'Unos datos llegan de la red con un campo `x`, y quien los escribió no conocía tu programa ni tus nombres. Si lo que importa es que tengan lo que vas a leer, pedir además que se llamen igual estorba.',
  definicion:
    'La regla por la que dos [[tipo|tipos]] son el mismo, o uno sirve donde se pide el otro, si tienen la misma forma.',
  frontera:
    'No distingue lo que se guarda igual y significa otra cosa. En TypeScript, además, no hace falta que la forma sea idéntica. Vale con que lo que se da tenga, como mínimo, los campos que se piden.',
  falsosAmigos: [
    {
      palabra: 'duck typing',
      idioma: 'en',
      aclaracion:
        'Es la costumbre de Python de usar un objeto si tiene el método que hace falta. Se parece, pero se comprueba al ejecutar y mirando solo lo que se usa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La siguen los tipos que se construyen, como los punteros y los arrays. Dos `int *` son el mismo tipo en cualquier archivo.',
    },
    cpp: {
      como: 'Igual que en C. Una plantilla se le parece, porque acepta cualquier tipo que tenga las operaciones que usa.',
      codigo: 'int* a;\nint* b = a;   // el mismo tipo, y nadie lo ha declarado',
    },
    java: { como: 'La siguen los arrays. `int[]` es el mismo tipo en todo el programa.' },
    python: {
      como: 'El lenguaje no compara tipos por su forma. Las anotaciones pueden hacerlo, con `typing.Protocol`, y lo comprueba un programa aparte.',
    },
    rust: {
      como: 'La siguen las tuplas, los arrays y las referencias. `(i32, i32)` es el mismo tipo lo escriba quien lo escriba.',
    },
    cuda: { como: 'La de C++.' },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Es una manera de contestar si dos tipos son el mismo.',
    },
  ],
  citas: [
    { recurso: '08-paper-1996-cardelli-type-systems', lugar: 'pág. 9' },
    { recurso: '08-guide-2026-typescript-handbook-generics', lugar: '«Variance Annotations»' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.4' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Types»' },
  ],
});
