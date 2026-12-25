import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cuenta-de-bits',
  nombre: 'cuenta de bits',
  ingles: 'population count',
  variantes: ['cuenta de unos', 'population count', 'popcount', 'popcnt', 'Hamming weight'],
  necesidad:
    'Un conjunto se puede guardar con un bit por elemento, y saber cuántos tiene es saber cuántos unos hay.',
  definicion: 'El número de [[bit|bits]] a 1 que hay en una palabra o en un array de palabras.',
  frontera:
    'Dice cuántos son y no dónde están. Para saber dónde está el primero se cuentan los ceros que tiene a la derecha, y esa es otra instrucción.',
  falsosAmigos: [
    {
      palabra: 'bit length',
      idioma: 'en',
      aclaracion:
        'Es lo que ocupa un número sin los ceros de delante. La longitud de 8 es 4, y solo tiene un bit a 1.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Desde C23, `stdc_count_ones`, en `<stdbit.h>`. Antes, `__builtin_popcount` en GCC y Clang.',
      codigo: 'unsigned unos = stdc_count_ones(x);',
    },
    cpp: { como: '`std::popcount`, en `<bit>`, desde C++20. Pide un entero sin signo.' },
    java: { como: '`Integer.bitCount` y `Long.bitCount`.' },
    python: {
      como: 'El método `bit_count` de `int`, desde Python 3.10.',
      codigo: '(0b1011).bit_count()  # 3',
    },
    rust: { como: 'El método `count_ones` de los enteros.' },
    cuda: { como: '`__popc` y `__popcll`, en código de dispositivo.' },
  },
  vecinos: [
    {
      termino: 'mascara-de-bits',
      vinculo: 'se-distingue-de',
      explicacion: 'La máscara señala unos bits concretos, y la cuenta solo dice cuántos hay.',
    },
  ],
  citas: [{ recurso: 'mula-lemire-2018-avx2-popcnt', lugar: 'pág. 1' }],
});
