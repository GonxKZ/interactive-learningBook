import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aliasing-estricto',
  nombre: 'aliasing estricto',
  ingles: 'strict aliasing',
  variantes: ['strict aliasing', 'TBAA', 'type-based alias analysis'],
  necesidad:
    'Con dos punteros delante, el compilador tendría que suponer siempre que pueden llevar al mismo sitio y volver a leer la memoria después de cada escritura. En C, los tipos de los punteros le dan un motivo para descartarlo muchas veces.',
  definicion:
    'Suposición que hace un compilador de C o de C++ cuando ve dos accesos con tipos distintos: si la norma no deja llegar a un mismo [[objeto]] con los dos, da por hecho que no hay [[aliasing]] entre ellos y optimiza en consecuencia.',
  frontera:
    'La norma no la nombra ni la exige. Lo que dice la norma es con qué tipos se puede acceder a un objeto, y de ahí sacan los compiladores la suposición. Con `-fno-strict-aliasing` renuncian a ella y el programa sigue siendo igual de incorrecto para la norma. No sirve entre dos punteros del mismo tipo, para los que existe `restrict`.',
  falsosAmigos: [
    {
      palabra: 'aliasing',
      idioma: 'en',
      aclaracion:
        'A secas es que dos expresiones lleven al mismo sitio, algo corriente y legal. El estricto es una suposición sobre cuándo no puede pasar.',
    },
    {
      palabra: 'strict',
      idioma: 'en',
      aclaracion:
        'No quiere decir que el compilador vigile con más rigor. Al contrario, se fía de ti y casi nunca avisa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'GCC la aplica desde `-O2` y Clang desde `-O1`. Se apaga con `-fno-strict-aliasing`.',
      codigo:
        'int f(int *a, float *b) {\n    *a = 1;\n    *b = 0.0f;\n    return *a;   /* el compilador puede devolver 1 sin leer */\n}',
    },
    cpp: {
      como: 'La misma suposición, a partir de una lista de tipos algo distinta. `std::byte` puede leer cualquier objeto y `char8_t` no.',
    },
    java: {
      como: 'Cada objeto lleva su clase y no se puede mirar como si fuera de otra, así que el compilador puede usar los tipos sin fiarse de nadie.',
    },
    python: {
      noExiste: 'No hay punteros con tipo. Cada nombre lleva a un objeto que sabe cuál es el suyo.',
    },
    rust: {
      noExiste:
        'La suposición sale de los préstamos: una `&mut` no tiene alias mientras se usa, sea del tipo que sea lo que haya detrás. Con dos punteros crudos de tipos distintos al mismo sitio, `rustc` 1.98 vuelve a leer.',
    },
    cuda: {
      como: 'El código del dispositivo es C++ y tiene la misma regla, pero `nvcc` 13.4 no la aprovechó con nuestra función: vuelve a leer la memoria. Para prometer que dos punteros no se pisan está `__restrict__`.',
    },
  },
  vecinos: [
    {
      termino: 'aliasing',
      vinculo: 'presupone',
      explicacion: 'Es una suposición sobre cuándo no lo hay.',
    },
    {
      termino: 'restrict',
      vinculo: 'se-distingue-de',
      explicacion:
        '`restrict` lo escribe quien programa para un puntero concreto. El aliasing estricto se deduce de los tipos, sin que nadie lo pida.',
    },
    {
      termino: 'procedencia',
      vinculo: 'se-distingue-de',
      explicacion:
        'La procedencia separa punteros del mismo tipo según el objeto del que salieron. El aliasing estricto solo mira los tipos.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.1, párr. 7 y nota 85' },
    { recurso: '04-especificacion-2025-gcc-optimize-strict-aliasing', lugar: '-fstrict-aliasing' },
  ],
});
