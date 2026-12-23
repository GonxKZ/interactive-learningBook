import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aliasing-xor-mutabilidad',
  nombre: 'compartir o cambiar',
  ingles: 'aliasing XOR mutability',
  variantes: ['aliasing XOR mutabilidad', 'aliasing xor mutability', 'compartido o mutable'],
  necesidad:
    'Un vector que se muda mientras alguien lo recorre y dos hilos que suman en el mismo sitio parecen fallos distintos. En los dos hay alguien que mira y alguien que cambia a la vez.',
  definicion:
    'Regla de Rust según la cual, en cada momento, a un valor se llega por muchos caminos que solo miran o por uno que puede cambiarlo. Es la primera de las dos reglas de los [[prestamo|préstamos]].',
  frontera:
    'Habla de los permisos y no de lo que se haga con ellos. Dos `&mut` chocan aunque ninguno llegue a escribir. Y hay tipos, como `Cell`, que dejan cambiar un valor compartido con condiciones que ponen ellos.',
  falsosAmigos: [
    {
      palabra: 'XOR',
      idioma: 'en',
      aclaracion:
        'El «o exclusivo» de verdad exigiría una de las dos cosas. Aquí puede no haber ninguna, porque un valor puede estar sin prestar.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se promete a mano con `restrict`, y el compilador se fía. Si la promesa es falsa, el comportamiento no está definido.',
    },
    cpp: { noExiste: 'La norma no tiene `restrict`. GCC y Clang tienen `__restrict__`.' },
    java: { noExiste: 'Dos variables pueden llevar al mismo objeto y cambiarlo por las dos.' },
    python: { noExiste: 'Dos nombres pueden llevar al mismo objeto y cambiarlo por los dos.' },
    rust: { como: 'La comprueba el compilador en todo el código que no es `unsafe`.' },
    cuda: { como: 'Se promete a mano con `__restrict__`, como en C++ con GCC.' },
  },
  vecinos: [
    {
      termino: 'prestamo',
      vinculo: 'presupone',
      explicacion: 'La regla dice qué préstamos pueden convivir.',
    },
    {
      termino: 'comprobador-de-prestamos',
      vinculo: 'se-implementa-con',
      explicacion: 'Es quien la hace cumplir al compilar.',
    },
  ],
  citas: [
    { recurso: '10-2026-the-rust-programming-language-print', lugar: '§4.2, «The Rules of References»' },
    { recurso: '10-2026-rustonomicon-print', lugar: '«Aliasing»' },
  ],
});
