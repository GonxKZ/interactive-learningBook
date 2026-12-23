import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mixin',
  nombre: 'mixin',
  ingles: 'mixin',
  variantes: ['mixins'],
  necesidad:
    'Un registro de lo que se hace y un límite de tamaño valen para una pila, para una cola y para cualquier otra cosa. Escribirlos dentro de cada una es escribirlos muchas veces.',
  definicion:
    'Una clase pequeña que añade una sola cosa a otra, pensada para combinarse. En C++ se hace con una plantilla que hereda de su propio parámetro.',
  frontera: 'El orden en que se ponen cambia lo que hace el conjunto, porque cada una ve la de debajo.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay herencia.' },
    cpp: {
      como: 'Una plantilla que hereda de su parámetro.',
      codigo: 'template <typename Base>\nstruct ConLimite : Base {};',
    },
    java: { como: 'Interfaces con métodos `default`, que no pueden guardar datos.' },
    python: {
      como: 'Herencia múltiple, con `super()` para llamar a la siguiente.',
      codigo: 'class Mia(ConLimite, Pila): pass',
    },
    rust: { como: 'Rasgos con métodos ya escritos, o un tipo que envuelve a otro.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'herencia', vinculo: 'presupone', explicacion: 'Cada capa hereda de la de debajo.' },
    {
      termino: 'crtp',
      vinculo: 'se-distingue-de',
      explicacion: 'En CRTP la base recibe a la derivada. Aquí es la derivada la que recibe a la base.',
    },
  ],
  citas: [{ recurso: '07-book-2016-wikibooks-more-cpp-idioms', lugar: 'cap. 52' }],
});
