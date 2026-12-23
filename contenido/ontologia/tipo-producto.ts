import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-producto',
  nombre: 'tipo producto',
  ingles: 'product type',
  variantes: ['tipos producto'],
  necesidad: 'Una carta de la baraja tiene un palo y un número, los dos a la vez.',
  definicion:
    'El tipo cuyos valores llevan dentro un valor de cada uno de otros tipos. Tiene tantos valores como salen de multiplicar los de sus partes.',
  frontera:
    'El tamaño en memoria es otra cuenta. Un `std::pair<bool, bool>` tiene cuatro valores y ocupa dos bytes, que dan para muchos más.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'Una `struct`.', codigo: 'struct Carta { enum Palo palo; int numero; };' },
    cpp: { como: 'Una `struct`, `std::pair` o `std::tuple`.', codigo: 'std::pair<Palo, int> carta;' },
    java: {
      como: 'Un `record`, o cualquier clase con varios campos.',
      codigo: 'record Carta(Palo palo, int numero) {}',
    },
    python: { como: 'Una tupla o una clase con `@dataclass`.', codigo: 'carta = ("copas", 7)' },
    rust: { como: 'Una tupla o una `struct`.', codigo: 'struct Carta { palo: Palo, numero: u8 }' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [{ termino: 'tipo', vinculo: 'es-un', explicacion: 'Está hecho con otros.' }],
  citas: [
    { recurso: '08-book-2019-milewski-ctfp', lugar: 'cap. 6, §6.1' },
    { recurso: '05-2016-harper-practical-foundations-programming-languages-abridged', lugar: 'cap. 10' },
  ],
});
