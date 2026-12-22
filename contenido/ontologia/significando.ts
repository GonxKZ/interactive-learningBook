import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'significando',
  nombre: 'significando',
  ingles: 'significand',
  variantes: ['significand'],
  necesidad:
    'De 6,5 · 10²⁰ y 6,5 · 10⁻³ hay que poder decir que tienen las mismas cifras y distinto tamaño. Hace falta un nombre para la parte que lleva las cifras.',
  definicion:
    'Parte de un número de [[coma-flotante|coma flotante]] que contiene sus cifras significativas. Multiplicado por la base elevada al exponente da el valor, salvo el signo. En los números normales en base dos va de 1 a menos de 2.',
  frontera:
    'No coincide con lo que se guarda. En binary32 y binary64 se guarda solo la fracción, que es el significando sin su primera cifra, porque en un número normal esa cifra es un 1 y se da por sabida. Por eso un formato con 23 bits de fracción tiene un significando de 24. Otros textos lo tratan como un entero en lugar de como un número entre 1 y 2, y entonces el exponente cambia para compensarlo.',
  falsosAmigos: [
    {
      palabra: 'mantisa',
      idioma: 'es',
      aclaracion:
        'Es el nombre antiguo y todavía el más oído. En una tabla de logaritmos, la mantisa es la parte decimal de un logaritmo, que crece de otra manera que las cifras del número. Aquí se usa significando.',
    },
  ],
  lenguajes: {
    c: {
      como: '`frexp`, de `<math.h>`, separa un número en significando y exponente, pero lo devuelve entre 0,5 y 1. Las macros `FLT_MANT_DIG` y `DBL_MANT_DIG` dicen cuántas cifras tiene.',
      codigo: 'int e;\ndouble s = frexp(6.5, &e);   /* s es 0.8125 y e es 3 */',
    },
    cpp: { como: '`std::numeric_limits<double>::digits` vale 53, contando la cifra que no se guarda.' },
    java: {
      como: '`Double.toHexString` lo enseña en hexadecimal y `Math.getExponent` da el exponente.',
      codigo: 'Double.toHexString(6.5);   // 0x1.ap2',
    },
    python: {
      como: '`math.frexp(6.5)` da `(0.8125, 3)`, y `sys.float_info.mant_dig` vale 53.',
    },
    rust: { como: 'La constante `f64::MANTISSA_DIGITS` vale 53. Conserva la palabra antigua en el nombre.' },
    cuda: { como: '`frexp` está disponible en el código del dispositivo, igual que en C.' },
  },
  vecinos: [
    {
      termino: 'coma-flotante',
      vinculo: 'parte-de',
      explicacion: 'Con el signo y el exponente, compone el número.',
    },
    {
      termino: 'ulp',
      vinculo: 'se-distingue-de',
      explicacion: 'La ulp es lo que vale una unidad de su última cifra, y depende también del exponente.',
    },
  ],
  citas: [
    { recurso: 'goldberg-1991-floating-point', lugar: 'p. 174 y nota 2; bit oculto, p. 191' },
    { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 2 y 3' },
  ],
});
