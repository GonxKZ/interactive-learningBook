import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'acceso-fantasma',
  nombre: 'acceso fantasma',
  ingles: 'ghost read, ghost write',
  variantes: ['accesos fantasma', 'ghost read', 'ghost reads', 'ghost write', 'ghost writes'],
  necesidad:
    'Un bucle usa `dt` en todas las vueltas y `dt` no cambia. En el código máquina, el programa vuelve a leerlo de la memoria cada vez, y en lo que has escrito no se nota.',
  definicion:
    'Lectura o escritura que el compilador repite en cada vuelta de un bucle porque no puede demostrar que sobra. Suele ser un miembro del objeto que, para él, podría haber cambiado con lo que el bucle escribe a través de un puntero.',
  frontera:
    'La copia en una variable local lo quita, y vale mientras nadie tenga que ver el valor a medias. Si otra parte del programa cambia el miembro de verdad durante el bucle, las dos versiones hacen cosas distintas.',
  falsosAmigos: [
    {
      palabra: 'lectura fantasma',
      idioma: 'es',
      aclaracion:
        'En una base de datos es una búsqueda que, al repetirla, encuentra filas nuevas de otra transacción. No tiene que ver con esto.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo mismo que en C++, con los campos a los que se llega por un puntero a la estructura. Con ese puntero `restrict`, desaparece.',
      codigo: 'const float paso = c->dt;',
    },
    cpp: {
      como: 'Al objeto se llega por `this`, y cada miembro es un acceso a la memoria. Copiarlo antes del bucle basta.',
      codigo: 'const float paso = dt;',
    },
    java: {
      noExiste:
        'Un elemento de un array y un campo nunca son la misma variable. Escribir en el array no puede cambiar el campo, y el compilador lo sabe.',
    },
    python: {
      noExiste:
        'El intérprete busca `self.dt` cada vez que lo lee, porque es lo que dice el programa. Copiarlo a una variable local ahorra la búsqueda, y el motivo es otro.',
    },
    rust: {
      noExiste:
        'Mientras hay una `&mut self`, nadie más puede llegar al objeto. rustc se lo cuenta a LLVM, y el mismo bucle lee los miembros una sola vez, antes de empezar.',
    },
    cuda: {
      como: 'Como en C++, cuando el kernel llega a los datos a través de una estructura con punteros.',
    },
  },
  vecinos: [
    {
      termino: 'aliasing',
      vinculo: 'presupone',
      explicacion:
        'Si no pudiera haber dos nombres para el mismo sitio, el compilador sabría que el miembro no ha cambiado.',
    },
    {
      termino: 'restrict',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es la promesa de que por otro puntero no se llega a lo mismo. Puesta en el puntero al objeto, el compilador deja de releer. Puesta en los miembros, GCC 15 y Clang 21 releen igual.',
    },
  ],
  citas: [{ recurso: '15_pap_2014_acton_data_oriented_design_cppcon', lugar: 'diap. 132 a 138' }],
});
