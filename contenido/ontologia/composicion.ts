import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'composicion',
  nombre: 'composición',
  ingles: 'composition',
  variantes: ['composition', 'object composition', 'componer objetos'],
  necesidad:
    'Una ración necesita una fracción, y ya hay una clase que sabe cuidarla. Copiar dentro sus dos enteros obligaría a escribir otra vez todas sus comprobaciones.',
  definicion:
    'Hacer un [[objeto]] con otros dentro, como miembros. Los de dentro ocupan parte de los bytes del de fuera, nacen antes de que se ejecute el cuerpo de su constructor y mueren después del cuerpo de su destructor.',
  frontera:
    'Si el miembro es un puntero o una referencia, el otro objeto está en otro sitio y puede morir antes o después. Unos llaman a eso agregación y otros, también composición. En C++ hay que mirar quién lo destruye.',
  falsosAmigos: [
    {
      palabra: 'herencia',
      idioma: 'es',
      aclaracion:
        'Al heredar, la clase nueva ofrece todo lo que ofrecía la otra. Al componer, ofrece lo que decida, y nadie de fuera sabe qué lleva dentro.',
    },
    {
      palabra: 'function composition',
      idioma: 'en',
      aclaracion:
        'Componer funciones es pasar el resultado de una a la siguiente. Comparten el nombre y nada más.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una `struct` con otra dentro.',
      codigo: 'struct racion {\n    struct fraccion parte;\n    int gramos;\n};',
    },
    cpp: {
      como: 'Un miembro de otra clase, inicializado en la lista del constructor.',
      codigo: 'class Racion {\n    Fraccion parte_;\n    int gramos_;\n};',
    },
    java: {
      como: 'El campo guarda una referencia. El otro objeto está en su propio sitio, y puede haber más referencias a él.',
    },
    python: { como: 'Un atributo que lleva a otro objeto. También es una referencia.' },
    rust: { como: 'Un campo de otro tipo, con sus bytes dentro, como en C++.' },
    cuda: {
      como: 'Vale lo de C++. Un objeto sin punteros dentro se puede copiar a la GPU de una vez, y esa es una buena razón para componer así.',
    },
  },
  vecinos: [
    {
      termino: 'invariante-de-clase',
      vinculo: 'se-distingue-de',
      explicacion: 'El conjunto recibe gratis las de sus piezas, porque no hay piezas que no las cumplan.',
    },
    {
      termino: 'constructor',
      vinculo: 'presupone',
      explicacion: 'El del conjunto llama primero a los de sus miembros.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.2, párr. 2, y §11.9.3, párr. 13' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.120' },
  ],
});
