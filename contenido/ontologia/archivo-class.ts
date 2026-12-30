import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'archivo-class',
  nombre: 'archivo class',
  ingles: 'class file',
  variantes: ['archivos class', 'archivo `class`', 'archivo `.class`', 'archivos `.class`'],
  necesidad:
    'Un programa de C compilado solo sirve para una clase de procesador y un sistema operativo. Quien quiera que lo mismo funcione en todos necesita un formato que no diga nada de ninguno de los dos.',
  definicion:
    'El archivo en el que se guarda una clase compilada para la máquina virtual de Java. Lleva una tabla de constantes con todos los nombres que usa, sus campos y sus métodos, y el [[bytecode]] de cada uno. No contiene ninguna dirección de memoria.',
  frontera:
    'No es un ejecutable, porque el sistema operativo no sabe qué hacer con él. Tampoco es el código fuente comprimido. Se han perdido los comentarios y los nombres de las variables locales, y no hace falta que haya salido de un programa escrito en Java. Un archivo `.jar` es un ZIP con muchos de estos dentro.',
  falsosAmigos: [
    {
      palabra: 'class',
      idioma: 'en',
      aclaracion:
        'En el código fuente, la palabra con la que empieza una clase. De un solo archivo fuente pueden salir varios archivos class, uno por cada clase que haya dentro.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Lo más parecido es el archivo objeto, que lleva código de una máquina concreta y nombres por resolver.',
    },
    cpp: { noExiste: 'Como en C, se compila a archivos objeto para un procesador concreto.' },
    java: {
      como: 'Los escribe `javac`, uno por clase, y `javap -v` enseña lo que hay dentro.',
      codigo: 'javac Suma.java\njavap -v Suma.class',
    },
    python: {
      como: 'Los `.pyc` guardan también bytecode, pero cada versión de CPython tiene el suyo y no lee los de otra.',
      codigo: "import py_compile\npy_compile.compile('suma.py')   # __pycache__/suma.cpython-314.pyc",
    },
    rust: { noExiste: 'Se compila a código de máquina.' },
    cuda: {
      noExiste:
        'PTX cumple un papel parecido entre distintas GPU de NVIDIA. Es un texto en ensamblador, con otro formato.',
    },
  },
  vecinos: [
    {
      termino: 'bytecode',
      vinculo: 'se-distingue-de',
      explicacion:
        'El bytecode son las instrucciones. El archivo lleva además los nombres, los tipos y todo lo que hace falta para comprobarlas.',
    },
    {
      termino: 'verificador-de-bytecode',
      vinculo: 'se-distingue-de',
      explicacion:
        'El archivo puede venir de cualquiera y decir cualquier cosa. El verificador es quien mira si se puede ejecutar.',
    },
  ],
  citas: [
    { recurso: '09-2026-jvms27', lugar: '§4.1, pp. 76 y 77' },
    { recurso: '09-2026-jvms27', lugar: '§1.2, p. 2' },
  ],
});
