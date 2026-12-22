import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desplazamiento-de-bits',
  nombre: 'desplazamiento',
  ingles: 'bit shift',
  variantes: ['desplazamiento de bits', 'desplazamiento lógico', 'desplazamiento aritmético', 'bit shift'],
  necesidad:
    'Para multiplicar por dos, para llegar a un bit del medio o para juntar varios datos en un entero hay que mover los bits de sitio sin cambiar su orden.',
  definicion:
    'Mover todos los [[bit|bits]] de un entero `k` lugares. Hacia la izquierda entran ceros y equivale a multiplicar por 2ᵏ. Hacia la derecha equivale a dividir entre 2ᵏ redondeando hacia abajo, si entran ceros en un número sin signo (*lógico*) o copias del signo en uno con signo (*aritmético*).',
  frontera:
    'Con un número negativo, desplazar a la derecha y dividir con `/` no dan lo mismo en C, porque la división redondea hacia el cero. Y desplazar tantos lugares como bits tiene el número es comportamiento indefinido en C, aunque el procesador haga algo concreto.',
  falsosAmigos: [
    {
      palabra: 'offset',
      idioma: 'en',
      aclaracion:
        'También se traduce por desplazamiento. Es la distancia en bytes desde el principio de algo, como el campo de un `struct`.',
    },
  ],
  lenguajes: {
    c: {
      como: '`<<` y `>>`. Con negativos, `>>` lo decide la implementación y `<<` es indefinido.',
      codigo: '1u << 3 /* 8 */\n22u >> 2 /* 5 */',
    },
    cpp: {
      como: 'Los mismos operadores. Desde C++20, `>>` con signo es aritmético y `<<` está definido también con negativos.',
    },
    java: {
      como: '`>>` es aritmético y `>>>`, lógico. De la cuenta solo se usan los cinco bits bajos con `int` y los seis bajos con `long`, así que `1 << 32` es 1.',
    },
    python: {
      como: '`<<` y `>>` sin tope de bits. `>>` redondea hacia abajo, igual que `//`, y una cuenta negativa es un error.',
    },
    rust: {
      como: '`>>` es aritmético en los tipos con signo y lógico en los demás. Desplazar tantos lugares como bits o más cuenta como desbordamiento.',
    },
    cuda: { como: 'Los de C++.' },
  },
  vecinos: [
    {
      termino: 'mascara-de-bits',
      vinculo: 'presupone',
      explicacion: 'La máscara de un bit se escribe `1u << k`.',
    },
    {
      termino: 'potencia-de-dos',
      vinculo: 'presupone',
      explicacion: 'Correr `k` lugares cambia cada peso en un factor 2ᵏ.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.8, párr. 3 a 5' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.7' },
    { recurso: '09-2026-jls27', lugar: '§15.19' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Arithmetic and Logical Binary Operators»' },
    { recurso: '09-2026-python-library-stdtypes', lugar: '«Bitwise Operations on Integer Types»' },
  ],
});
