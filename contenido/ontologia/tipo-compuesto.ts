import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-compuesto',
  nombre: 'tipo compuesto',
  ingles: 'compound type',
  variantes: ['tipos compuestos', 'compound type', 'compound types'],
  necesidad:
    'Con unos pocos tipos hechos no se puede describir una partícula ni una lista. Hace falta poder decir «tres de estos seguidos», «la dirección de uno de aquellos» o «uno de cada, juntos», y repetirlo cuantas veces convenga.',
  definicion:
    'En C++, un [[tipo|tipo]] que se construye a partir de otros. Lo son los arrays, las funciones, los punteros, las referencias, las clases, las uniones, las enumeraciones y los punteros a miembro.',
  frontera:
    'Compuesto no quiere decir grande ni con partes. Un `int*` es compuesto y guarda una sola dirección, y una enumeración es compuesta y guarda un número.',
  falsosAmigos: [
    {
      palabra: 'tipo de clase',
      idioma: 'es',
      aclaracion:
        'Las clases son una de las ocho maneras de hacer un tipo compuesto. Un puntero lo es también y no es una clase.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se llaman *derived types*, tipos derivados, y son los arrays, las `struct`, las uniones, las funciones, los punteros y los atómicos.',
    },
    cpp: {
      como: 'Son ocho maneras de construir y se aplican unas sobre otras. `int*(&)[3]` es una referencia a un array de tres punteros a `int`.',
    },
    java: {
      como: 'Los de referencia, que son las clases, las interfaces, los arrays y las variables de tipo.',
    },
    python: {
      noExiste:
        'Los tipos no se construyen con una notación. Una lista guarda objetos de cualquier tipo, y el suyo es solo `list`.',
    },
    rust: {
      como: 'Las tuplas, los arrays, las rebanadas, las referencias, los punteros, las funciones, y los `struct`, `enum` y `union` que escribe cada uno.',
    },
    cuda: { como: 'Los de C++. Un puntero no dice en su tipo a qué memoria apunta.' },
  },
  vecinos: [
    { termino: 'tipo', vinculo: 'es-un', explicacion: 'Es el otro de los dos grupos de la norma de C++.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.4, párr. 1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5, párr. 25' },
    { recurso: '09-2026-jls27', lugar: '§4.3' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Types»' },
  ],
});
