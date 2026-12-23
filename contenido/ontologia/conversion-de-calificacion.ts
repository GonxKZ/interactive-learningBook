import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conversion-de-calificacion',
  nombre: 'conversión de calificación',
  ingles: 'qualification conversion',
  variantes: ['conversiones de calificación'],
  necesidad:
    'Una función que recibe un `int const*` tiene que servir también para un `int` que se puede cambiar. Alguien tiene que añadir ese `const` por el camino.',
  definicion:
    'La que cambia un puntero por otro que señala a lo mismo con más `const` o `volatile`. La hace sola el compilador cuando no abre ninguna manera de escribir donde no se podía.',
  frontera:
    'Con un solo asterisco siempre se puede añadir. Con dos o más, añadir `const` en un piso obliga a ponerlo en todos los que hay entre ese y el de fuera. Quitarlo pide un `const_cast`.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Solo se puede añadir en el primer piso. Pasar de `int **` a `int const *const *` no está permitido, y GCC da un error y Clang un aviso.',
      codigo: 'int const *p = &n;',
    },
    cpp: {
      como: 'Llega a cualquier piso si se cierran los de fuera.',
      codigo: 'char** a;\nchar const* const* b = a;',
    },
    java: { noExiste: 'No hay calificadores.' },
    python: { noExiste: 'No hay calificadores.' },
    rust: {
      como: 'Un `&mut T` se puede usar donde se pide un `&T`, y mientras tanto el primero no se puede usar.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'calificador-cv', vinculo: 'presupone', explicacion: 'Es lo que se añade.' },
    {
      termino: 'puntero',
      vinculo: 'presupone',
      explicacion: 'Solo tiene sentido con algo que lleva a otro objeto.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.3.6, párr. 3' }],
});
