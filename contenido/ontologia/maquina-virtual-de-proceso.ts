import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'maquina-virtual-de-proceso',
  nombre: 'máquina virtual',
  ingles: 'process virtual machine',
  variantes: ['máquinas virtuales', 'máquina virtual de proceso', 'VM'],
  necesidad:
    'Recorrer el árbol de un programa es lento, y traducirlo a código de máquina obliga a hacerlo para cada procesador. Hace falta algo intermedio que se escriba una vez y repita poco trabajo.',
  definicion:
    'Un programa que ejecuta las instrucciones de un procesador inventado para un lenguaje. Lleva la cuenta de por dónde va, guarda los valores y hace lo que dice cada instrucción.',
  frontera:
    'Ejecuta un programa, dentro de un proceso corriente. Las máquinas virtuales en las que se instala otro sistema operativo imitan un ordenador entero, con su disco y su tarjeta de red, y las de L no tienen nada de eso. Que las instrucciones sean inventadas no obliga a interpretarlas. La JVM y los navegadores las traducen a código de máquina mientras el programa corre.',
  falsosAmigos: [
    {
      palabra: 'virtual machine',
      idioma: 'en',
      aclaracion:
        'En una empresa de servidores es un ordenador simulado que se alquila. Se llaman igual y resuelven problemas distintos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No suele tener. Se compila para el procesador. Compilado a WebAssembly corre en la de un navegador.',
    },
    cpp: { como: 'Como en C.' },
    java: {
      como: 'La JVM. Su especificación dice qué hace cada instrucción, y hay varias implementaciones.',
      codigo: 'javap -c Programa   // enseña sus instrucciones',
    },
    python: {
      como: 'La de CPython es parte del intérprete, y sus instrucciones cambian de una versión a otra.',
      codigo: 'import dis\ndis.dis(lambda a, b: a + b)',
    },
    rust: { como: 'No tiene. Se compila para el procesador, y también a WebAssembly.' },
    cuda: {
      como: 'PTX son las instrucciones de una máquina inventada. El controlador de la tarjeta las traduce a las de cada GPU antes de ejecutarlas.',
    },
  },
  vecinos: [
    {
      termino: 'bytecode',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la forma en que se escriben las instrucciones que ejecuta.',
    },
    {
      termino: 'interprete',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un intérprete puede recorrer el árbol o el texto. Una máquina virtual ejecuta instrucciones, y para tenerlas hay que compilar antes.',
    },
  ],
  citas: [
    { recurso: '06-2021-nystrom-crafting-interpreters-15-a-virtual-machine', lugar: '§15.1' },
    { recurso: '06-2005-ierusalimschy-implementation-of-lua-5-0', lugar: 'pág. 2 y 11' },
  ],
});
