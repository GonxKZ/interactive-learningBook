import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria',
  nombre: 'memoria',
  ingles: 'memory',
  variantes: ['memorias', 'memory'],
  necesidad:
    'Un procesador tiene sitio para unas pocas decenas de números y un programa necesita miles o millones. Hace falta un sitio grande del que se pueda pedir cualquiera de ellos.',
  definicion:
    'Conjunto de celdas del mismo tamaño, numeradas desde 0. Cada una guarda un número, y se lee o se escribe diciendo su [[direccion|dirección]]. En casi todos los ordenadores actuales cada celda es de un byte.',
  frontera:
    'Los programas no ven la memoria tal como es. El sistema operativo le da a cada uno su propia numeración, el procesador guarda copias en las cachés, y dos núcleos pueden ver los cambios en distinto orden. La fila de celdas numeradas sigue siendo lo que ve un programa que va solo.',
  falsosAmigos: [
    {
      palabra: 'almacenamiento',
      idioma: 'es',
      aclaracion:
        'El disco también guarda datos, pero el procesador no puede pedirle un byte por su número en una instrucción. Hay que copiarlos antes a la memoria.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Cualquier objeto es una fila de bytes con su dirección, y se puede recorrer con un puntero a `unsigned char`.',
      codigo: 'unsigned char *p = (unsigned char *)&x;',
    },
    cpp: {
      como: 'Igual que en C, con reglas propias sobre cuándo empieza a existir un objeto en esos bytes.',
    },
    java: {
      como: 'No se ven las direcciones. El programa pide objetos, y la máquina virtual decide dónde ponerlos y los mueve cuando le conviene.',
    },
    python: {
      como: 'No se ven las direcciones. Con `memoryview` se pueden leer y escribir los bytes de algunos objetos.',
    },
    rust: { como: 'Se ven con referencias y punteros. Leer un puntero suelto exige `unsafe`.' },
    cuda: {
      como: 'La GPU tiene varias, con tamaños y velocidades muy distintos, y el programa dice en cuál está cada dato.',
    },
  },
  vecinos: [
    {
      termino: 'direccion',
      vinculo: 'se-distingue-de',
      explicacion: 'La dirección dice qué celda. La memoria tiene lo que hay dentro.',
    },
    {
      termino: 'registro',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un registro está dentro del procesador y se elige por su nombre en la propia instrucción.',
    },
    {
      termino: 'celda-sram',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una de las maneras de fabricar cada bit. La memoria principal usa otra.',
    },
  ],
  citas: [
    { recurso: 'von-neumann-1945-edvac', lugar: '§2.4 y §2.5, p. 2 y 3' },
    { recurso: 'bartlett-2004-programming-ground-up', lugar: 'cap. 2, p. 7 a 9' },
  ],
});
