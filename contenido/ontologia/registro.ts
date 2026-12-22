import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro',
  nombre: 'registro',
  ingles: 'register',
  variantes: ['registros', 'register'],
  necesidad:
    'Un biestable guarda una cifra. Las cuentas se hacen con números enteros, y todas sus cifras tienen que copiarse en el mismo instante para que no se mezclen dos números.',
  definicion:
    'Conjunto de biestables con el mismo reloj que guarda un número, o cualquier otra cosa que quepa en sus bits. Dentro de un procesador es la memoria más pequeña y la más rápida.',
  frontera:
    'Los registros con nombre que ve quien programa, como `rax`, no son siempre los mismos biestables. Un procesador moderno tiene muchos más de los que se pueden nombrar y va cambiando a cuál se refiere cada nombre.',
  falsosAmigos: [
    {
      palabra: 'registro',
      idioma: 'es',
      aclaracion:
        'También se llama así a cada ficha de un archivo o de una base de datos (*record*), a un archivo en el que se anotan sucesos (*log*) y a una dirección de memoria por la que se manda sobre un aparato. En inglés son palabras distintas.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No se pueden nombrar desde el lenguaje. La palabra `register` solo sugiere que una variable se va a usar mucho, prohíbe pedir su dirección con `&`, y los compiladores deciden por su cuenta.',
      codigo: 'register int i = 0;   // &i no compila',
    },
    cpp: {
      como: 'Desde C++17, `register` no significa nada y no se puede usar. El compilador reparte los registros solo.',
    },
    java: {
      como: 'La máquina virtual de Java no ofrece registros en los que hacer cuentas, trabaja con una pila. Quien los usa es el compilador que traduce a instrucciones del procesador mientras el programa se ejecuta.',
    },
    python: {
      como: 'No hay manera de nombrarlos. Cada operación pasa por decenas de instrucciones del intérprete, que es quien los usa.',
    },
    rust: {
      como: 'Solo se nombran al escribir ensamblador con `asm!`.',
      codigo: 'asm!("add {0}, {1}", inout(reg) x, in(reg) y);',
    },
    cuda: {
      como: 'Cada hilo de una GPU tiene los suyos, y el número que gasta un programa influye en cuántos hilos caben a la vez. El ensamblador intermedio, PTX, los declara con `.reg`.',
    },
  },
  vecinos: [
    {
      termino: 'biestable',
      vinculo: 'se-implementa-con',
      explicacion: 'Lleva uno por bit, todos con el mismo reloj.',
    },
    {
      termino: 'banco-de-registros',
      vinculo: 'parte-de',
      explicacion: 'Un procesador agrupa los suyos en un banco y los elige por su número.',
    },
  ],
  citas: [
    { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.5, fig. 4.13' },
    { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.2' },
  ],
});
