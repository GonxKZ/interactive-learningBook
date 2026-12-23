import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-incompleto',
  nombre: 'tipo incompleto',
  ingles: 'incomplete type',
  variantes: ['tipos incompletos', 'incomplete type', 'incomplete types'],
  necesidad:
    'Un nodo de una lista guarda un puntero a otro nodo, y en ese momento su propia definición está a medias. Un archivo pasa punteros a `Motor` y no quiere saber qué lleva un motor. En los dos casos hay un tipo con nombre del que falta el tamaño.',
  definicion:
    'Un [[tipo|tipo]] del que todavía no se sabe el tamaño ni qué hay dentro. Es el de una clase declarada y no definida, el de un array sin número de elementos y, siempre, `void`.',
  frontera:
    'Se puede apuntar a él y, salvo con `void`, hacerle referencia y declarar funciones que lo reciban o lo devuelvan. No se puede crear uno, medirlo, mirar dentro ni avanzar un puntero suyo. Destruirlo con `delete` compila en C++23 y puede dejar sin llamar al destructor, y en C++26 no compila.',
  falsosAmigos: [
    {
      palabra: 'clase abstracta',
      idioma: 'es',
      aclaracion:
        'De una clase abstracta no se pueden crear objetos aunque esté completa. Se sabe cuánto mide y qué lleva, y lo que falta es el cuerpo de alguna función.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es la base de los tipos opacos. Una biblioteca da punteros a `struct motor` y se guarda para ella los campos.',
      codigo: 'struct motor;\nvoid arrancar(struct motor *m);',
    },
    cpp: {
      como: 'Dentro de sus propias llaves, una clase está incompleta hasta la última. El cuerpo de sus funciones se compila como si ya estuviera completa.',
      codigo: 'struct Motor;\nMotor* guardado;   // vale\nMotor m;           // no compila',
    },
    java: {
      noExiste:
        'Las variables de una clase guardan referencias, que miden siempre lo mismo. No hace falta conocer la clase por dentro para declararlas, y no hay declaraciones a medias.',
    },
    python: { noExiste: 'Un nombre se refiere a un objeto que ya existe.' },
    rust: {
      noExiste:
        'No hay declaraciones a medias, y el orden en el archivo da igual. Se le parecen los tipos sin tamaño conocido, como `str`, que también se usan a través de una referencia.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'tipo-completo',
      vinculo: 'alternativa-a',
      explicacion:
        'Un mismo tipo es incompleto en un punto del archivo y completo más abajo, cuando se ha visto su definición.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.1, párr. 5 y 6' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.2.9, párr. 5' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5, párr. 1' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Dynamically Sized Types»' },
  ],
});
