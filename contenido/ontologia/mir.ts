import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mir',
  nombre: 'MIR',
  ingles: 'mid-level intermediate representation',
  variantes: ['representación intermedia de nivel medio', 'mid-level IR'],
  necesidad:
    'En el texto de un programa hay `for`, `match`, `?`, métodos encadenados y valores que se destruyen sin que se vea. Comprobar algo sobre eso obliga a tratar cada forma por separado.',
  definicion:
    'Forma en la que rustc escribe cada función antes de pasársela a LLVM. Es un [[grafo-de-flujo-de-control]] con instrucciones muy simples, donde cada préstamo, cada movimiento y cada `drop` tiene su línea y cada valor intermedio, su variable.',
  frontera:
    'Es de rustc y no del lenguaje. Se puede ver con `--emit=mir`, y su forma cambia de una versión a otra. LLVM tiene la suya, más cerca de la máquina y sin préstamos.',
  falsosAmigos: [
    {
      palabra: 'MIR',
      idioma: 'en',
      aclaracion:
        'LLVM llama igual a otra representación, «machine IR», que está casi al final de su camino.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'GCC tiene GIMPLE, que hace un papel parecido en GCC. Clang pasa del árbol a LLVM IR.' },
    cpp: { noExiste: 'Igual que en C.' },
    java: { noExiste: 'Lo que más se le parece es el bytecode, y ese sí forma parte de la norma.' },
    python: { noExiste: 'Lo que más se le parece es el bytecode de CPython.' },
    rust: { como: 'Se pide al compilador.', codigo: 'rustc --emit=mir programa.rs' },
    cuda: { noExiste: 'El compilador de CUDA tiene PTX, que ya es para una máquina.' },
  },
  vecinos: [
    {
      termino: 'grafo-de-flujo-de-control',
      vinculo: 'es-un',
      explicacion: 'Está cortado en bloques, y cada uno acaba diciendo a cuáles se puede ir.',
    },
  ],
  citas: [{ recurso: '10-2026-rustc-dev-guide-print', lugar: '«MIR borrow check»' }],
});
