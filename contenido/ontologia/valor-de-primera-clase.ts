import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'valor-de-primera-clase',
  nombre: 'valor de primera clase',
  ingles: 'first-class value',
  variantes: [
    'valores de primera clase',
    'primera clase',
    'segunda clase',
    'first-class value',
    'first-class citizen',
    'first-class',
  ],
  necesidad:
    'En un mismo lenguaje, con un número se puede hacer de todo y con una función o con un array a lo mejor no. Hace falta una manera de decir a qué cosas no se les pone ninguna pega.',
  definicion:
    'Un valor con el que se puede hacer todo lo que el lenguaje deja hacer con los números. Guardarlo en una variable, pasarlo a una función, devolverlo y ponerlo en medio de una expresión.',
  frontera:
    'Depende del lenguaje y no de la cosa. Un puntero a función de C se guarda y se devuelve como un número, pero en C no se puede escribir una función dentro de otra y devolverla con lo que tenía alrededor.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Un array no lo es. No se asigna ni se devuelve.',
      codigo: 'int a[3], b[3];  /* a = b no compila */',
    },
    cpp: null,
    java: null,
    python: {
      como: 'Lo son todos los valores, también las funciones.',
      codigo: 'elige = sin if x > 1 else cos',
    },
  },
  vecinos: [
    {
      termino: 'clausura',
      vinculo: 'se-implementa-con',
      explicacion:
        'Es lo que hace falta para que una función escrita dentro de otra se pueda devolver y siga encontrando sus variables.',
    },
  ],
  citas: [
    { recurso: '05-1967-strachey-fundamental-concepts-in-programming-languages', lugar: '§3.5.1, p. 22' },
    { recurso: '05-2007-ierusalimschy-et-al-hopl3-evolution-of-lua', lugar: 'p. 2' },
  ],
});
