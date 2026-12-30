import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-enhebrado',
  nombre: 'código enhebrado',
  ingles: 'threaded code',
  variantes: [],
  necesidad:
    'Si todas las instrucciones de una máquina virtual vuelven al principio del mismo bucle, todas pasan por el mismo salto, y al procesador le cuesta adivinar adónde irá.',
  definicion:
    'Una manera de escribir el [[despacho-de-bytecode|despacho]] en la que cada instrucción salta directamente al código de la siguiente, sin volver a ningún bucle.',
  frontera:
    'Si el bytecode guarda la dirección del código de cada instrucción se llama *directo*. Si guarda un número y la dirección se busca en una tabla, como en este capítulo, hay una lectura más por instrucción. Un compilador puede convertir un `switch` en algo parecido copiando el despacho, y también puede juntar los saltos que tú habías separado.',
  falsosAmigos: [
    {
      palabra: 'thread',
      idioma: 'en',
      aclaracion:
        'No tiene que ver con los hilos de ejecución. El hilo es el que va cosiendo una instrucción con la siguiente.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma no lo permite. GCC y Clang tienen etiquetas que se pueden guardar en una tabla.',
      codigo: 'static void *adonde[] = {&&suma, &&fin};\ngoto *adonde[*ip++];',
    },
    cpp: { como: 'Con la misma extensión que en C.' },
    java: { noExiste: 'No hay manera de saltar a una dirección guardada en una variable.' },
    python: { noExiste: 'No tiene `goto`.' },
    rust: { noExiste: 'No tiene `goto`. Se hace con llamadas que no vuelven, y depende del compilador.' },
    cuda: { noExiste: 'No se usa. Las GPU llevan mal los saltos a sitios distintos en cada hilo.' },
  },
  vecinos: [
    {
      termino: 'despacho-de-bytecode',
      vinculo: 'se-distingue-de',
      explicacion: 'El despacho es el trabajo. El código enhebrado es una manera de hacerlo.',
    },
  ],
  citas: [
    {
      recurso: '06-2003-ertl-gregg-structure-performance-interpreters',
      lugar: '§2, pág. 4 a 6',
    },
  ],
});
