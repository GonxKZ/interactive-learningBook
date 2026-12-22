import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'instancia',
  nombre: 'instancia',
  ingles: 'instance',
  variantes: ['instancias', 'instance'],
  necesidad:
    'Al hablar de una clase hay que separar lo que está una sola vez, como el código de `mover`, de lo que se repite en cada partícula, como su posición. Hace falta una palabra para cada uno de los ejemplares.',
  definicion:
    'Un [[objeto|objeto]] visto como ejemplar de un [[tipo|tipo]]. Decir que `p` es una instancia de `Particula` señala el tipo del que sale y que puede haber otras como ella.',
  frontera:
    'En C++, un objeto de una clase que hereda de otra contiene un objeto de la clase base, y se dice que es instancia de las dos. Y la palabra se usa también fuera de los objetos. Al rellenar los huecos de una plantilla se obtiene una instancia de la plantilla, que es una función o una clase.',
  falsosAmigos: [
    {
      palabra: 'instance',
      idioma: 'en',
      aclaracion:
        'En inglés *for instance* quiere decir «por ejemplo», y *instance* es también un caso de algo. En la nube, una *instance* es una máquina virtual alquilada.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma dice que una `struct` no puede llevar dentro una instancia de sí misma, y sí un puntero a una. También llama «instancia» a cada uno de los objetos que nacen de la misma declaración: si una función se llama a sí misma, cada llamada tiene una instancia nueva de sus variables.',
    },
    cpp: {
      como: 'La norma prefiere decir «objeto de tipo `T`». En los libros, «instancia de `T`» suele querer decir eso mismo cuando `T` es una clase.',
    },
    java: {
      como: 'Un objeto es una instancia de una clase o un array. `instanceof` pregunta si un objeto se puede usar como uno de cierto tipo.',
      codigo: 'Particula p = new Particula(0, 3);\np instanceof Object   // true',
    },
    python: {
      como: 'Todo objeto lo es de su tipo, también los números. `isinstance(3, int)` da `True`.',
    },
    rust: {
      como: 'Se dice de los valores de una `struct`, aunque la palabra corriente es «valor de tipo `T`».',
    },
    cuda: { como: 'La de C++.' },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'es-un',
      explicacion:
        'Una instancia de una clase es un objeto. La palabra no añade nada a lo que hay en la memoria, solo dice desde dónde se mira.',
    },
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Se es instancia de un tipo.',
    },
  ],
  citas: [
    { recurso: '09-2026-jls27', lugar: '§4.3.1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 6, y §6.7.3.2, párr. 3' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.2, párr. 1 y 2' },
    { recurso: '08-guide-2026-python-datamodel', lugar: '§3.1' },
  ],
});
