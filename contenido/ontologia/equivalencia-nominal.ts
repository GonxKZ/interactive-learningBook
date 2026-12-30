import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'equivalencia-nominal',
  nombre: 'equivalencia nominal',
  ingles: 'nominal typing',
  variantes: ['nominal typing', 'by-name equivalence', 'equivalencia por nombre', 'tipado nominal'],
  necesidad:
    'Una posición y una velocidad son las dos un entero. Para que el compilador impida poner una donde va la otra, tiene que tratarlas como tipos distintos aunque por dentro sean iguales.',
  definicion:
    'La regla por la que dos [[tipo|tipos]] son el mismo solo si son la misma declaración, sin mirar qué llevan dentro.',
  frontera:
    'Casi ningún lenguaje la usa para todo. En C++ va por nombre lo que se define, que son las clases y las enumeraciones, y por forma lo que se construye, como los punteros y los arrays.',
  falsosAmigos: [
    {
      palabra: 'alias de tipo',
      idioma: 'es',
      aclaracion:
        '`using Metros = int;` pone un nombre nuevo a `int` y no crea ningún tipo. Un `Metros` y un `int` se mezclan sin queja.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Dos `struct` con etiquetas distintas son tipos distintos, aunque tengan los mismos miembros.',
    },
    cpp: {
      como: 'Cada definición de clase crea un tipo nuevo.',
      codigo:
        'struct Posicion { int x; };\nstruct Velocidad { int x; };\nPosicion p = Velocidad{3};   // no compila',
    },
    java: {
      como: 'Dos clases con los mismos campos son tipos distintos, y una clase cumple una interfaz solo si dice que la implementa.',
    },
    python: {
      como: 'Dos clases con los mismos atributos son distintas, y `isinstance` las separa. Las operaciones no lo miran. Les basta con que el objeto tenga lo que se le pide.',
    },
    rust: {
      como: 'La referencia llama nominales a los `struct` y a los `enum`. Los de un solo campo se usan mucho para separar cosas que se guardan igual.',
    },
    cuda: { como: 'La de C++.' },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Es una manera de contestar si dos tipos son el mismo.',
    },
    {
      termino: 'equivalencia-estructural',
      vinculo: 'alternativa-a',
      explicacion: 'Una compara declaraciones y la otra, contenido.',
    },
  ],
  citas: [
    { recurso: '08-paper-1996-cardelli-type-systems', lugar: 'pág. 9' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.3, párr. 1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.3.4, párr. 9' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Structs»' },
  ],
});
