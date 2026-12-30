import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-de-codigo',
  nombre: 'objeto de código',
  ingles: 'code object',
  variantes: ['objetos de código'],
  necesidad:
    'Las instrucciones de una función no se bastan solas. Llevan números que señalan constantes y variables, y hace falta algo que guarde esas tablas junto a ellas y que se pueda escribir en un archivo.',
  definicion:
    'En CPython, objeto que guarda el resultado de compilar una función, una clase o un archivo. Tiene las instrucciones, las constantes, los nombres, cuánta pila hace falta y de qué línea salió cada cosa.',
  frontera:
    'No es la función. Una función es otro objeto, que apunta a uno de código y le añade el nombre, los valores por defecto y las variables de fuera. Ejecutar un `def` diez veces hace diez funciones que comparten un objeto de código.',
  falsosAmigos: [
    {
      palabra: 'object code',
      idioma: 'en',
      aclaracion:
        'Con las palabras al revés es otra cosa, el código máquina que deja un compilador en un archivo `.o`. En un objeto de código de CPython no hay código máquina.',
    },
  ],
  lenguajes: {
    c: {
      noExiste: 'El compilador deja código máquina en un archivo, y el programa no lo ve como un valor.',
    },
    cpp: {
      noExiste: 'Como en C. Una lambda es un objeto, y lo que lleva dentro son las variables capturadas.',
    },
    java: {
      como: 'Lo más parecido es el atributo `Code` de cada método en el archivo `.class`, con su bytecode y la pila que necesita. Las constantes van aparte y las comparte toda la clase.',
    },
    python: {
      como: 'Se llega a él por `__code__`, y `compile` devuelve uno.',
      codigo:
        "def doble(x):\n    return x * 2\n\ndoble.__code__.co_consts\ndoble.__code__.co_varnames   # ('x',)",
    },
    rust: { noExiste: 'Rust se compila a código máquina, y no queda ningún objeto que lo represente.' },
    cuda: { noExiste: 'Los kernels se compilan a PTX o a código de la GPU, que se carga como un módulo.' },
  },
  vecinos: [
    {
      termino: 'marco-de-llamada',
      vinculo: 'se-distingue-de',
      explicacion:
        'El objeto de código no cambia de una llamada a otra, salvo en lo que aprende. En el marco está lo de cada llamada, con sus variables y por dónde va.',
    },
  ],
  citas: [
    { recurso: '09-2026-cpython-code-objects', lugar: 'introducción' },
    { recurso: '08-guide-2026-python-datamodel', lugar: '§3.2.13.1' },
  ],
});
