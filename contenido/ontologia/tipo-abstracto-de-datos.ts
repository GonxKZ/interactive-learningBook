import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-abstracto-de-datos',
  nombre: 'tipo abstracto de datos',
  ingles: 'abstract data type',
  variantes: ['tipos abstractos de datos', 'tipo abstracto', 'tipos abstractos', 'abstract data types'],
  necesidad:
    'Un programa usa un conjunto de números en cincuenta sitios. Un día hay que guardarlo de otra manera, y si los cincuenta miraban dentro, hay que cambiarlos todos.',
  definicion:
    'Tipo del que solo se conocen las operaciones que tiene y lo que hace cada una. Cómo se guardan sus valores solo lo saben esas operaciones.',
  frontera:
    'No necesita clases ni herencia. En C se hace con una `struct` declarada y sin definir en la cabecera. Y que no se vea lo de dentro es la mitad: hace falta además que esté dicho qué hace cada operación.',
  falsosAmigos: [
    {
      palabra: 'clase abstracta',
      idioma: 'es',
      aclaracion:
        'En Java y en C++ es una clase a la que le faltan métodos y de la que no se pueden hacer objetos. Se parece en el nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'tipo', vinculo: 'es-un', explicacion: 'Es un tipo que pone quien escribe el programa.' },
    { termino: 'abstraccion', vinculo: 'es-un', explicacion: 'Es la abstracción aplicada a unos datos.' },
    { termino: 'tipo-opaco', vinculo: 'se-implementa-con', explicacion: 'Es una manera de hacerlo en C.' },
  ],
  citas: [{ recurso: '05-1992-liskov-hopl2-history-of-clu', lugar: 'pp. 1, 2 y 9' }],
});
