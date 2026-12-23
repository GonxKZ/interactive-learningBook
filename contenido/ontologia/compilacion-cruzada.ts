import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compilacion-cruzada',
  nombre: 'compilación cruzada',
  ingles: 'cross-compilation',
  variantes: ['compilador cruzado', 'compiladores cruzados', 'compilar en cruzado', 'cross compiler'],
  necesidad:
    'En el procesador de una lavadora no cabe un compilador, y en una máquina recién fabricada todavía no hay ninguno.',
  definicion:
    'Compilar en una máquina para que el programa se ejecute en otra distinta. El compilador que lo hace es un compilador cruzado.',
  frontera:
    'Para tener un programa entero no basta con generar las instrucciones. Hacen falta también las bibliotecas y el enlazador de la otra máquina.',
  falsosAmigos: [
    {
      palabra: 'multiplataforma',
      idioma: 'es',
      aclaracion:
        'Se dice del programa que funciona en varias máquinas. Puede haberse compilado en cada una de ellas, sin nada cruzado.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un gcc suele construirse para un solo destino, y hay otro para cada uno de los demás. En clang se elige al llamarlo.',
      codigo: 'clang --target=riscv64-linux-gnu -c suma.c',
    },
    cpp: { como: 'Como en C.' },
    java: {
      noExiste:
        'No hace falta. `javac` escribe para la máquina virtual, que es la misma en todas partes. Lo que cambia de una a otra es la máquina virtual.',
    },
    python: { noExiste: 'Se reparte el texto. Solo se cruza lo que lleve dentro escrito en C.' },
    rust: {
      como: 'Se instala la biblioteca del destino y se dice cuál es.',
      codigo: 'cargo build --target aarch64-unknown-linux-gnu',
    },
    cuda: { como: 'Siempre. `nvcc` corre en la CPU y genera código para la GPU.' },
  },
  vecinos: [
    {
      termino: 'compilador',
      vinculo: 'es-un',
      explicacion: 'Es uno que no trabaja para la máquina en la que está.',
    },
    {
      termino: 'arranque-de-un-compilador',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es una de las maneras de arrancar en una máquina nueva, y también se usa todos los días con máquinas que ya tienen compilador.',
    },
  ],
  citas: [
    { recurso: '06-2005-wirth-compiler-construction-part1', lugar: 'p. 8' },
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'p. 5' },
  ],
});
