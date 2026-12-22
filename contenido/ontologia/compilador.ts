import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compilador',
  nombre: 'compilador',
  ingles: 'compiler',
  variantes: ['compiladores', 'compiler'],
  necesidad:
    'El procesador solo entiende sus propias instrucciones, que son miles y muy pequeñas. Alguien tiene que escribirlas a partir de un texto que se pueda leer, y hacerlo a mano para cada máquina no hay quien lo aguante.',
  definicion:
    'Programa que lee otro programa entero, escrito en un lenguaje, y escribe uno equivalente en otro lenguaje, casi siempre el de un procesador. Mientras lo lee comprueba que cumple las reglas y avisa de lo que no.',
  frontera:
    'Traducir no obliga a llegar hasta el procesador. Hay compiladores que se quedan en un lenguaje intermedio, para que lo ejecute otro programa, y los hay que trabajan mientras el programa está en marcha.',
  falsosAmigos: [
    {
      palabra: 'intérprete',
      idioma: 'es',
      aclaracion:
        'Un intérprete ejecuta el programa él mismo, sin dejar escrito un archivo de instrucciones. Muchos lenguajes usan las dos cosas a la vez.',
    },
  ],
  lenguajes: {
    c: {
      como: 'GCC y Clang leen los archivos `.c` y escriben instrucciones de un procesador concreto. Detrás de la orden `gcc` trabajan varios programas, uno detrás de otro.',
    },
    cpp: {
      como: 'Los mismos, `g++` y `clang++`. Tardan bastante más, porque las plantillas les hacen generar código para cada tipo con el que se usan.',
    },
    java: {
      como: '`javac` escribe *bytecode*, las instrucciones de una máquina que no existe en silicio. Al ejecutar, la máquina virtual compila otra vez, ya para el procesador, las partes que más se usan.',
    },
    python: {
      como: 'CPython traduce el texto a su propio *bytecode* al empezar y lo va interpretando. Compila sin que nadie se lo pida, y por eso parece que no lo hace.',
    },
    rust: {
      como: '`rustc` comprueba, además de los tipos, quién es dueño de cada dato, y rechaza programas que en C compilarían.',
    },
    cuda: {
      como: '`nvcc` separa el código de la CPU del de la GPU, da el primero a un compilador de C++ y traduce el segundo por su cuenta.',
    },
  },
  vecinos: [
    {
      termino: 'ejecutable',
      vinculo: 'se-distingue-de',
      explicacion: 'El compilador es el programa que traduce. El ejecutable es lo que deja escrito.',
    },
    {
      termino: 'codigo-fuente',
      vinculo: 'presupone',
      explicacion: 'Sin un texto que leer no hay nada que traducir.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-gcc-using-gnu-compiler-collection',
      lugar: '§3.2',
    },
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§5.1.1.2',
    },
  ],
});
