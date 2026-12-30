import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-fundamental',
  nombre: 'tipo fundamental',
  ingles: 'fundamental type',
  variantes: ['tipos fundamentales', 'fundamental type', 'fundamental types'],
  necesidad:
    'Los tipos se construyen unos sobre otros. Un puntero necesita saber a qué apunta y un array, de qué es. En algún sitio hay que empezar, y las reglas del lenguaje necesitan un nombre para esos primeros.',
  definicion:
    'En C++, un [[tipo|tipo]] que trae hecho el lenguaje. Son los enteros, con `bool` y los de carácter, los de coma flotante, `void` y `std::nullptr_t`.',
  frontera:
    'Los hay que miden lo mismo y guardan los mismos valores, como `long` y `long long` en Linux de 64 bits, y son tipos distintos. `std::string` no es fundamental, porque es una clase de la biblioteca.',
  falsosAmigos: [
    {
      palabra: 'primitive type',
      idioma: 'en',
      aclaracion:
        'Es el nombre de Java para algo parecido. Allí `void` no es un tipo, y los tamaños están fijados.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se llaman *basic types*, y son los de carácter, los enteros y los de coma flotante. `void` va aparte.',
    },
    cpp: {
      como: 'La norma fija un ancho mínimo para los enteros, y cada implementación decide el suyo. `sizeof` lo dice.',
    },
    java: {
      como: 'Son ocho y se llaman primitivos, `boolean`, `byte`, `short`, `int`, `long`, `char`, `float` y `double`. Los siete de números miden lo mismo en todas las máquinas.',
    },
    python: {
      noExiste:
        'Un número es un objeto con su tipo, igual que una lista. Hay tipos que trae el intérprete, y se comportan como los demás.',
    },
    rust: {
      como: 'Se llaman primitivos. Entran ahí `bool`, los números, `char`, `str` y `!`, que no tiene ningún valor. El tamaño va en el nombre, como en `i32`.',
    },
    cuda: { como: 'Los de C++. `float2` o `int4`, que parecen propios de la GPU, son `struct`.' },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'es-un',
      explicacion: 'Es uno de los dos grupos en que la norma de C++ reparte los tipos.',
    },
    {
      termino: 'tipo-compuesto',
      vinculo: 'se-distingue-de',
      explicacion: 'Los fundamentales vienen dados y los compuestos se hacen a partir de otros.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5' },
    { recurso: '09-2026-jls27', lugar: '§4.2' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Types»' },
  ],
});
