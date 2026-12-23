import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'movimiento-destructivo',
  nombre: 'movimiento destructivo',
  ingles: 'destructive move',
  variantes: ['movimientos destructivos', 'destructive move'],
  necesidad:
    'Al pasar un vector de una variable a otra sin copiar lo que hay detrás, dos variables tienen la misma dirección. Si las dos se destruyen, se libera dos veces. Hay que hacer algo con la primera.',
  definicion:
    'Mover un valor de modo que el sitio de donde sale quede como si no se le hubiera dado ninguno. Se copian sus bytes al sitio nuevo, el nombre viejo ya no se puede leer y su [[destructor]] no se ejecuta. Es la manera de mover de Rust.',
  frontera:
    'No destruye el valor, que sigue entero en su sitio nuevo. Lo que se acaba es el nombre de antes. Y se puede volver a usar la variable si se le da otro valor.',
  falsosAmigos: [
    {
      palabra: 'move',
      idioma: 'en',
      aclaracion:
        '`std::move` de C++ no mueve nada. Da permiso para mover, y quien mueve es el constructor que reciba ese permiso.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Al copiar una estructura con un puntero dentro hay dos con la misma dirección. Quien programa recuerda cuál vale.',
    },
    cpp: {
      noExiste:
        'El objeto movido sigue vivo y su destructor se ejecuta. El constructor de movimiento tiene que dejarlo sin nada que liberar, y si la clase no lo escribe, el compilador mueve campo a campo.',
    },
    java: { noExiste: 'Asignar un objeto a otra variable no lo mueve. Las dos llevan a él.' },
    python: { noExiste: 'Una asignación pone otro nombre al mismo objeto, y el primero sigue valiendo.' },
    rust: {
      como: 'Es lo que hace `=` con los tipos que no son `Copy`, y también pasar un argumento o devolver un resultado.',
      codigo: 'let b = a; // a ya no se puede leer',
    },
    cuda: { noExiste: 'Vale lo mismo que en C++.' },
  },
  vecinos: [
    {
      termino: 'propietario',
      vinculo: 'presupone',
      explicacion: 'Lo que pasa de un sitio a otro es la obligación de destruir el valor.',
    },
    {
      termino: 'bandera-de-drop',
      vinculo: 'se-implementa-con',
      explicacion:
        'Si el movimiento depende de una condición, el programa apunta en una bandera si ha ocurrido.',
    },
  ],
  citas: [
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Moved and copied types»' },
    {
      recurso: '10-2026-the-rust-programming-language-print',
      lugar: '§4.1, «Variables and Data Interacting with Move»',
    },
  ],
});
