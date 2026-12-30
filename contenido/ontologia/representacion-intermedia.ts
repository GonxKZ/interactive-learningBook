import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'representacion-intermedia',
  nombre: 'representación intermedia',
  ingles: 'intermediate representation',
  variantes: ['representaciones intermedias', 'intermediate representation'],
  necesidad:
    'El texto de un programa está pensado para las personas, y el código máquina, para un procesador. Un compilador que quiera mejorar programas necesita una forma en la que cada operación tenga nombre y todas se parezcan.',
  definicion:
    'La forma en que un compilador guarda el programa mientras trabaja con él, entre el lenguaje de partida y el código máquina. Puede ser un árbol, una lista de instrucciones cortas agrupadas en bloques o un grafo, y un mismo compilador suele usar varias.',
  frontera:
    'No tiene por qué existir fuera del compilador. Las de GCC solo se escriben si se piden para mirarlas, y la de LLVM tiene además un formato de archivo. El bytecode de Java es a la vez la salida de `javac` y la representación de la que parte la máquina virtual.',
  falsosAmigos: [
    {
      palabra: 'code',
      idioma: 'en',
      aclaracion:
        '*Intermediate code* es otro nombre de lo mismo. El código objeto, en cambio, ya está en las instrucciones del procesador.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma no la menciona. GCC usa GENERIC, GIMPLE y RTL, y Clang, la de LLVM. Se ven con `-fdump-tree-all` y con `-emit-llvm`.',
    },
    cpp: {
      como: 'Las mismas que en C, porque los compiladores de los dos lenguajes comparten todo lo que viene después de leer el texto.',
    },
    java: { como: '`javac` escribe bytecode, y se ve con `javap -c`.' },
    python: { como: 'CPython traduce cada función a su propio bytecode, y se ve con el módulo `dis`.' },
    rust: {
      como: '`rustc` tiene varias propias, y la última, MIR, son bloques básicos. De ahí pasa a la de LLVM.',
    },
    cuda: {
      como: '`nvcc` traduce la parte de la GPU a la representación de LLVM, y de ella saca PTX, que hace de representación intermedia entre el compilador y cada modelo de GPU.',
    },
  },
  vecinos: [
    {
      termino: 'codigo-fuente',
      vinculo: 'se-distingue-de',
      explicacion:
        'Se construye a partir de él, y por el camino se pierden los comentarios, los espacios y muchas veces los nombres.',
    },
    {
      termino: 'codigo-maquina',
      vinculo: 'se-distingue-de',
      explicacion:
        'Lo ejecuta un procesador concreto. La representación intermedia todavía no ha elegido instrucciones ni registros.',
    },
    {
      termino: 'compilador',
      vinculo: 'parte-de',
      explicacion: 'Una mitad del compilador la escribe y la otra la lee.',
    },
  ],
  citas: [
    { recurso: '06-2012-stanford-cs143-23-intermediate-representation', lugar: 'p. 1 y 2' },
    { recurso: '06-2020-cornell-cs6120-lesson-02-representing-programs-bril', lugar: '«Gist»' },
  ],
});
