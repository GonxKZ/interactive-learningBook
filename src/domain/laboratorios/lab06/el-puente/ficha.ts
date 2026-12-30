import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab06/el-puente',
  titulo: 'El puente',
  resumen:
    'Qué queda de los genéricos de Java después de compilar. Se borran los tipos, aparecen métodos que nadie ha escrito y cada línea comprueba lo que recibe. Después se ejecuta, y se ve para qué servía cada cosa.',
  representa: [
    'Los descriptores, las firmas y los puentes que escribe `javac` 21, comparados con los de 1922 programas genéricos generados al azar.',
    'Cómo busca la máquina virtual un método: por su nombre y su descriptor, desde la clase del objeto hacia arriba.',
    'Las comprobaciones que hacen los puentes y las que añade `javac` en cada línea, con la excepción y el mensaje de verdad.',
  ],
  omite: [
    'Cada línea se ejecuta como si estuviera en su propio `try`. En un programa normal, la primera excepción que nadie recoge lo para todo.',
    'Quitar los puentes no es una opción de `javac`. Para comprobar qué pasaría se han borrado de los archivos `.class` después de compilar.',
    'El 42 es un `int`, y `javac` lo mete en un `Integer` antes de pasarlo, con `Integer.valueOf`. Esa instrucción no se enseña.',
    '`javac` pone puentes también sin genéricos: cuando una clase pública hereda un método público de una que no lo es, y cuando un método devuelve un tipo más concreto que el que sobrescribe. Aquí no pasa ninguna de las dos cosas.',
    'Los comodines, `? extends` y `? super`, y los métodos con sus propios parámetros de tipo también se borran, y no salen aquí.',
    'HotSpot no busca el método de arriba abajo en cada llamada: guarda el resultado en una tabla, como se ve en la mesa de las llamadas.',
  ],
  fuentes: [
    { recurso: '09-2026-jls27', lugar: '§4.6, Type Erasure; §4.8, Raw Types, y PDF p. 678' },
    { recurso: '08-paper-1998-bracha-odersky-wadler-gj', lugar: 'pp. 1 y 2' },
  ],
};
