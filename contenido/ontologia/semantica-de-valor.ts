import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'semantica-de-valor',
  nombre: 'semántica de valor',
  ingles: 'value semantics',
  variantes: ['value semantics', 'tipo valor', 'tipos valor'],
  necesidad:
    'Quien escribe `b = a` tiene que saber si después hay dos cosas o una con dos nombres. De eso depende que cambiar `b` estropee `a`.',
  definicion:
    'Manera de portarse de un tipo en la que copiar un [[objeto|objeto]] da otro con el mismo [[valor|valor]] y sin nada en común. Lo que se le haga a uno no se nota en el otro.',
  frontera:
    'Lo decide el tipo, y no el lenguaje. En C++ un `std::vector` la tiene y un puntero, no, aunque los dos se copien con el mismo signo. Tampoco dice cuánto cuesta copiar. Con un vector grande, mucho.',
  falsosAmigos: [
    {
      palabra: 'paso por valor',
      idioma: 'es',
      aclaracion:
        'Es dar a una función una copia del argumento. Si el tipo es un puntero, se copia el puntero y la función sigue pudiendo cambiar lo que hay al otro lado.',
    },
    {
      palabra: 'semántica de referencia',
      idioma: 'es',
      aclaracion:
        'Es lo contrario. Copiar la variable deja dos nombres para el mismo objeto, como con un objeto de Java o una lista de Python.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La tienen los números y las `struct`, que se copian enteras al asignar, con los arrays que lleven dentro. Lo que cuelgue de un puntero se comparte.',
    },
    cpp: {
      como: 'La de C, y además cada clase puede decir qué hace su copia. Los tipos de la biblioteca que guardan datos la tienen.',
    },
    java: {
      como: 'Solo los ocho tipos primitivos. Las demás variables guardan una referencia. Con un objeto que no se puede cambiar, como `String`, la diferencia no se nota.',
    },
    python: {
      noExiste:
        'Una asignación da otro nombre al mismo objeto. Para tener dos hay que pedirlo, con `copy()` o con el módulo `copy`.',
    },
    rust: {
      como: 'Asignar mueve el valor, y el nombre de antes ya no se puede usar. Los tipos `Copy` se copian solos y los demás, llamando a `clone()`.',
    },
    cuda: { como: 'La de C++. Los argumentos de un núcleo se copian al lanzarlo.' },
  },
  vecinos: [
    {
      termino: 'copia-profunda',
      vinculo: 'se-implementa-con',
      explicacion: 'Un tipo que guarda sus datos fuera del objeto la necesita para portarse así.',
    },
    {
      termino: 'tipo-regular',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un tipo regular pide más. La copia tiene que ser igual que el original, y para eso hay que poder compararlos.',
    },
  ],
  citas: [
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.61' },
    { recurso: '08-book-2009-stepanov-elements-of-programming', lugar: '§1.3, p. 6' },
  ],
});
