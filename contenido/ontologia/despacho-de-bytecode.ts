import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'despacho-de-bytecode',
  nombre: 'despacho de bytecode',
  ingles: 'instruction dispatch',
  variantes: ['despacho', 'despacho de instrucciones'],
  necesidad:
    'Una máquina virtual tiene un trozo de código para cada instrucción. Entre dos instrucciones hay que averiguar cuál viene y llegar hasta su código, y eso se repite millones de veces.',
  definicion:
    'Lo que hace una [[maquina-virtual-de-proceso|máquina virtual]] entre una instrucción y la siguiente. Lee el número de la que toca y salta al código que la ejecuta.',
  frontera:
    'No cuenta lo que hace la instrucción ni leer sus operandos. En un compilador a código de máquina desaparece, porque el orden de las instrucciones ya está puesto en el programa.',
  falsosAmigos: [
    {
      palabra: 'despacho dinámico',
      idioma: 'es',
      aclaracion:
        'Es elegir qué método se llama según el tipo del objeto. Los dos acaban en un salto indirecto y no tienen más en común.',
    },
    {
      palabra: 'dispatcher',
      idioma: 'en',
      aclaracion:
        'En un sistema operativo es la parte que pone en marcha el proceso que ha elegido el planificador.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un `switch` dentro de un bucle, o una tabla de etiquetas con la extensión de GNU.',
      codigo: 'for (;;) switch (*ip++) { case SUMA: /* … */ break; }',
    },
    cpp: { como: 'Igual que en C.' },
    java: {
      como: 'Lo hace la JVM por ti. HotSpot genera al arrancar el código de cada instrucción, con su despacho al final.',
    },
    python: {
      como: 'Está dentro de CPython, en C. Al compilarlo con GCC o con Clang usa etiquetas.',
    },
    rust: { como: 'Un `match` dentro de un `loop`. No hay `goto`.' },
    cuda: { noExiste: 'La GPU ejecuta sus propias instrucciones y no hay ningún bucle que las reparta.' },
  },
  vecinos: [
    {
      termino: 'codigo-enhebrado',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera de hacerlo que pone un despacho al final de cada instrucción.',
    },
  ],
  citas: [
    {
      recurso: '06-2003-ertl-gregg-structure-performance-interpreters',
      lugar: '§2, pág. 4 a 7',
    },
    { recurso: '06-2021-nystrom-crafting-interpreters-15-a-virtual-machine', lugar: '§15.1.1' },
  ],
});
