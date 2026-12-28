import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'autoalojamiento',
  nombre: 'autoalojamiento',
  ingles: 'self-hosting',
  variantes: ['autoalojado', 'autoalojados', 'self-hosted', 'self-hosting'],
  necesidad:
    'Quien hace un lenguaje suele pensar que es mejor que los que había. Lo raro sería escribir su compilador en uno de los de antes.',
  definicion:
    'Estar escrito en el mismo lenguaje que se compila. Un compilador autoalojado puede compilar su propio código y sacar la versión siguiente de sí mismo.',
  frontera:
    'No quiere decir que se baste solo. Le hace falta un ejecutable de una versión anterior, o alguien que lo compile por otro camino.',
  falsosAmigos: [
    {
      palabra: 'autoalojar',
      idioma: 'es',
      aclaracion:
        'Se usa mucho para tener un servicio en un servidor propio en vez de contratarlo. No tiene que ver con compiladores.',
    },
  ],
  lenguajes: {
    c: { como: 'El compilador de Ritchie estaba escrito en C.' },
    cpp: { como: 'GCC y Clang están escritos en C++ y se compilan a sí mismos.' },
    java: { como: '`javac` está escrito en Java. La máquina virtual de Oracle, en C++.' },
    python: {
      como: 'CPython no lo está. PyPy, el intérprete escrito en RPython, se acerca, porque RPython es una parte de Python.',
    },
    rust: { como: '`rustc` está escrito en Rust. El código máquina se lo hace LLVM, que está en C++.' },
    cuda: { noExiste: 'El compilador corre en la CPU y está escrito en C++.' },
  },
  vecinos: [
    {
      termino: 'arranque-de-un-compilador',
      vinculo: 'presupone',
      explicacion: 'Antes de compilarse a sí mismo la primera vez, alguien tuvo que compilarlo.',
    },
    {
      termino: 'evaluador-metacircular',
      vinculo: 'se-distingue-de',
      explicacion:
        'El evaluador ejecuta su lenguaje y siempre necesita otro debajo. El compilador traduce, y lo que sale corre solo.',
    },
  ],
  citas: [
    { recurso: '06-2021-nystrom-crafting-interpreters-01-introduction', lugar: '§1.3' },
    { recurso: '05-2026-bootstrappable-builds-best-practices', lugar: '«For compiler writers»' },
  ],
});
