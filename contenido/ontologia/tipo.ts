import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo',
  nombre: 'tipo',
  ingles: 'type',
  variantes: ['type'],
  necesidad:
    'Los cuatro bytes `00 00 80 3F` son el número 1 si se leen como `float` y el 1 065 353 216 si se leen como `int`, en un procesador que guarda primero el byte menos significativo. Los bytes no dicen cuál de los dos son. Hace falta llamar de alguna forma a lo que lo decide.',
  definicion:
    'Lo que dice cómo se interpretan unos bytes, qué valores pueden representar y qué operaciones se pueden hacer con ellos.',
  frontera:
    'En C el tipo no se guarda junto al dato: lo pone la expresión que lo lee, y en la memoria no queda nada que diga cuál era. En C++ pasa lo mismo salvo con las clases que tienen funciones virtuales, cuyos objetos llevan con qué averiguar el suyo. En Java y en Python lo lleva apuntado cada objeto. Además de los bytes, un tipo puede describir cosas que no ocupan memoria, como una función.',
  falsosAmigos: [
    {
      palabra: 'clase',
      idioma: 'es',
      aclaracion:
        'Una clase es una manera de definir un tipo. Hay tipos que no son clases, como `int` en C++ o en Java.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Cada expresión tiene uno, conocido al compilar. Hay tipos de objeto y tipos de función.',
      codigo: 'float f = 1.0f;\nint n;\nmemcpy(&n, &f, sizeof n);  /* los mismos bytes, leídos como int */',
    },
    cpp: {
      como: 'Como en C, más las clases, las plantillas y las referencias. Si la clase tiene funciones virtuales, `typeid` averigua durante la ejecución de qué tipo es el objeto.',
    },
    java: {
      como: 'Lo tienen las variables y las expresiones, al compilar, y también cada objeto mientras el programa corre. Se dividen en primitivos y de referencia.',
    },
    python: {
      como: 'Lo tiene el objeto, no el nombre: el mismo nombre puede referirse primero a un `int` y luego a una lista. El tipo de un objeto es, a su vez, un objeto.',
    },
    rust: {
      como: 'Lo tienen las variables, los elementos del programa y los valores. Define cómo se interpreta la memoria que guarda el valor y qué se puede hacer con él, y ahí entra quién es su dueño.',
    },
    cuda: {
      como: 'Los de C++, más algunos propios, como `dim3`, con el que se da el tamaño de una rejilla de hilos.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'se-distingue-de',
      explicacion:
        'El tipo es una descripción y el objeto, algo que ocupa sitio. De un mismo tipo puede haber miles de objetos, o ninguno.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5, párr. 1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.1.8, párr. 3' },
    { recurso: '09-2026-jls27', lugar: 'cap. 4' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Types»' },
  ],
});
