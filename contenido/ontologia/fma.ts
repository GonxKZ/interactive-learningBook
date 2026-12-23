import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fma',
  nombre: 'FMA',
  ingles: 'fused multiply-add',
  variantes: ['fused multiply-add', 'multiplicación y suma fusionadas'],
  necesidad:
    'Multiplicar y sumar seguido aparece en casi todos los cálculos, y hacerlo en dos instrucciones redondea dos veces.',
  definicion:
    'Operación que calcula x · y + z con un solo [[redondeo]] al final. El producto se guarda con todas sus cifras hasta que se le suma z.',
  frontera:
    'Su resultado nunca está más lejos del exacto que el de las dos operaciones por separado, y a menudo tiene otros bits. Un programa que cuenta con que x · x − y · y sea 0 cuando x e y son iguales puede encontrarse un número negativo muy pequeño. En un procesador sin esa instrucción la imita la biblioteca, y es mucho más lenta.',
  falsosAmigos: [
    {
      palabra: 'MAC',
      idioma: 'en',
      aclaracion:
        '*Multiply-accumulate* es el nombre general de multiplicar y acumular, y no dice cuántas veces se redondea.',
    },
  ],
  lenguajes: {
    c: {
      como: '`fma` y `fmaf`, de `<math.h>`. El compilador puede además juntar `a * b + c` por su cuenta, y con `-ffp-contract=off` no lo hace.',
    },
    cpp: { como: '`std::fma`. Vale lo mismo que en C para lo que junta el compilador.' },
    java: {
      como: '`Math.fma`, desde Java 9. El compilador no junta nada por su cuenta, porque cambiaría el resultado.',
    },
    python: { como: '`math.fma`, desde Python 3.13.' },
    rust: {
      como: '`mul_add`. El compilador no junta operaciones por su cuenta.',
      codigo: 'x.mul_add(y, z)   // x * y + z con un redondeo',
    },
    cuda: { como: '`fmaf` y `fma`. `nvcc` junta productos y sumas salvo que se le pase `--fmad=false`.' },
  },
  vecinos: [
    {
      termino: 'redondeo',
      vinculo: 'presupone',
      explicacion: 'Lo que la define es que redondea una vez en lugar de dos.',
    },
    {
      termino: 'reproducibilidad-numerica',
      vinculo: 'se-distingue-de',
      explicacion:
        'Usarla en una máquina y no en otra es uno de los motivos por los que se pierden los mismos bits.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-floating-point-13-5', lugar: '§2.3 y §4.3' },
    { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 5' },
    { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '`-ffp-contract`, p. 219 del PDF' },
  ],
});
