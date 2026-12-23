import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contraccion-fma',
  nombre: 'contracción',
  ingles: 'floating-point contraction',
  variantes: ['contracciones', 'contraer', 'contraction', 'floating-point contraction', 'contracción FMA'],
  necesidad:
    'Una multiplicación seguida de una suma cabe en una sola instrucción, y el compilador quiere usarla aunque el programa no la pida.',
  definicion:
    'Juntar en una [[fma]] un producto y una suma que en el programa están escritos por separado. Se ahorra una instrucción y un redondeo, y por eso el resultado puede tener otros bits.',
  frontera:
    'No cambia el orden de las operaciones ni el valor que se busca, solo cuántas veces se redondea. Cada compilador decide qué parejas junta, y puede cambiar de una versión a otra o al retocar el código de al lado.',
  falsosAmigos: [
    {
      palabra: 'contraction',
      idioma: 'en',
      aclaracion:
        'En álgebra de tensores es sumar sobre un índice que se repite, como en el producto de matrices.',
    },
  ],
  lenguajes: {
    c: {
      como: 'GCC lo hace si el procesador tiene FMA, salvo en los modos de la norma, como `-std=c23`. Se quita con `-ffp-contract=off`.',
    },
    cpp: {
      como: 'GCC lo hace en todos los modos si el procesador tiene FMA. Se quita con `-ffp-contract=off`.',
    },
    java: { como: 'No existe. El resultado de cada operación está fijado, y la FMA se pide con `Math.fma`.' },
    python: { como: 'No existe. CPython hace cada operación por separado, y la FMA se pide con `math.fma`.' },
    rust: {
      como: 'No existe. El compilador no junta nada por su cuenta, y la FMA se pide con `mul_add`.',
    },
    cuda: { como: '`nvcc` lo hace de serie. Se quita con `--fmad=false`.' },
  },
  vecinos: [
    {
      termino: 'fma',
      vinculo: 'se-distingue-de',
      explicacion:
        'La FMA es la operación, y se puede pedir con `fmaf`. La contracción es que el compilador la ponga sin que nadie la pida.',
    },
    {
      termino: 'redondeo',
      vinculo: 'presupone',
      explicacion: 'Lo que cambia es que se redondea una vez donde antes se redondeaba dos.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.6.1.5' },
    { recurso: '04-especificacion-2025-gcc-optimize-strict-aliasing', lugar: '«-ffp-contract»' },
  ],
});
