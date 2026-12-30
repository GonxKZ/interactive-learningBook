import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pila-de-operandos',
  nombre: 'pila de operandos',
  ingles: 'operand stack',
  variantes: ['pilas de operandos'],
  necesidad:
    'Al calcular `1 + 2 * 3` hay que guardar el 1 en algún sitio mientras se hace el producto. Un procesador tiene registros con nombre, y quien traduce tiene que repartirlos. Una pila evita ese reparto.',
  definicion:
    'La lista en la que una [[maquina-virtual-de-proceso|máquina virtual]] guarda los valores que ya ha calculado y todavía no ha usado. Las instrucciones no dicen dónde están sus operandos, porque son siempre los últimos que se han puesto.',
  frontera:
    'No es la pila de llamadas, que guarda por dónde iba cada función. Muchas máquinas las juntan, y entonces los operandos de una función están encima de sus variables. Tampoco tiene que existir al ejecutar. Un compilador puede leer el código, ver qué habría en cada lugar y usar registros.',
  falsosAmigos: [
    {
      palabra: 'stack',
      idioma: 'en',
      aclaracion:
        'Sin más, suele querer decir la pila de llamadas del programa, la que se desborda con una recursión sin fin.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'El lenguaje no la tiene. El compilador guarda los resultados intermedios en registros y, si no caben, en el marco de la función.',
    },
    cpp: { noExiste: 'Como en C, los resultados intermedios van a registros o al marco de la función.' },
    java: {
      como: 'Cada marco de la JVM tiene la suya, y su altura máxima va escrita en el archivo `.class`.',
      codigo: 'return a + b;   // iload_0, iload_1, iadd, ireturn',
    },
    python: {
      como: 'Cada marco de CPython lleva la suya detrás de las variables locales. `dis.stack_effect` dice cuánto la hace crecer cada instrucción.',
      codigo: "import dis\ndis.stack_effect(dis.opmap['POP_TOP'])   # -1",
    },
    rust: { noExiste: 'Se compila a código de máquina, y los resultados intermedios van a registros.' },
    cuda: { noExiste: 'PTX, su lenguaje intermedio, es de registros y puede usar los que quiera.' },
  },
  vecinos: [
    {
      termino: 'pila',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una guarda valores a medio usar y la otra, funciones a medio terminar. En la máquina de L comparten la misma lista.',
    },
    {
      termino: 'registro',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un registro tiene nombre y hay que decir cuál se usa. En la pila solo se llega al de encima.',
    },
  ],
  citas: [
    { recurso: '06-2021-nystrom-crafting-interpreters-15-a-virtual-machine', lugar: '§15.2' },
    {
      recurso: '05-2017-haas-rossberg-et-al-bringing-web-up-to-speed-webassembly',
      lugar: '§2.1, pág. 3',
    },
  ],
});
