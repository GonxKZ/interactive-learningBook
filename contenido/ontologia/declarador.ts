import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'declarador',
  nombre: 'declarador',
  ingles: 'declarator',
  variantes: ['declaradores'],
  necesidad:
    '`int* primera, ultima;` declara un puntero y un entero. Hace falta una palabra para lo que cambia de un nombre a otro cuando los dos comparten el `int`.',
  definicion:
    'La parte de una [[declaracion|declaración]] que lleva el nombre y lo que lo rodea, `*`, `&`, `[ ]` y `( )`. Dice qué se le hace al tipo del principio para obtener el del nombre.',
  frontera:
    'No incluye el tipo del principio ni el valor inicial. En `int* p = &n;`, el declarador es `* p`. Hay uno por cada nombre, y cada uno se lee como si estuviera solo.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Con asteriscos, corchetes y paréntesis alrededor del nombre. El asterisco va delante, y lo demás, detrás.',
      codigo: 'int *a[3];',
    },
    cpp: {
      como: 'Los de C, más las referencias, los punteros a miembro, los paquetes y el tipo de retorno escrito detrás.',
      codigo: 'int (&fila)[3] = notas;',
    },
    java: {
      como: 'Queda un resto de C. Los corchetes pueden ir con el nombre, y entonces solo valen para él.',
      codigo: 'int a[], b;   // un array y un entero',
    },
    python: { noExiste: 'Los nombres no se declaran, y las anotaciones llevan el tipo entero a un lado.' },
    rust: {
      noExiste:
        'El tipo va entero detrás de los dos puntos y se lee de izquierda a derecha, `let a: [&i32; 3];`.',
    },
    cuda: { como: 'Como en C++. `__global__` y los demás calificadores van con los especificadores.' },
  },
  vecinos: [
    {
      termino: 'especificador-de-declaracion',
      vinculo: 'se-distingue-de',
      explicacion: 'Los especificadores valen para todos los nombres de la línea. El declarador, para uno.',
    },
    {
      termino: 'declaracion',
      vinculo: 'parte-de',
      explicacion: 'Una declaración tiene uno por cada nombre.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.1, párrs. 1 y 2' }],
});
