import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-refinado',
  nombre: 'tipo refinado',
  ingles: 'refinement type',
  variantes: ['refinement type', 'refinement types', 'tipos refinados', 'refined type'],
  necesidad:
    'La firma de `reserva` dice que devuelve un puntero o nada. No dice cuándo devuelve nada, ni cuánto sitio queda después.',
  definicion:
    'Un tipo que lleva dentro algo que se sabe del valor. En `n @ int`, además de decir que hay un entero, se dice que ese entero es `n`, y `n` se puede usar en otra parte de la firma.',
  frontera:
    'Con él, comprobar los tipos ya no es cosa de unas pocas reglas. Hay que demostrar cuentas, y algunas las tiene que demostrar una persona.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'Con RefinedC, en atributos que el compilador pasa por alto.' },
    cpp: {
      noExiste: 'El tipo puede llevar un número si se conoce al compilar, como en `std::array<int, 4>`.',
    },
    java: { noExiste: 'Se comprueba al ejecutar, en el constructor.' },
    python: { noExiste: 'Se comprueba al ejecutar.' },
    rust: {
      como: 'Con RefinedRust, en atributos. El lenguaje solo admite números que se conozcan al compilar.',
    },
    cuda: { noExiste: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'especificacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una manera de escribirla, metida en los tipos de la firma.',
    },
  ],
  citas: [
    { recurso: '10-2021-sammler-et-al-refinedc-pldi21', lugar: '§1 y figura 1' },
    { recurso: '10-2024-gaher-et-al-refinedrust-pldi24', lugar: '§1' },
  ],
});
