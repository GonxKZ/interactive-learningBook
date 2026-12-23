import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'periferico',
  nombre: 'periférico',
  ingles: 'peripheral',
  variantes: ['periféricos', 'peripherals'],
  necesidad:
    'En un mismo chip hay un procesador y, a su lado, circuitos que mueven patas, cuentan tiempo o envían letras por un cable sin que el procesador los ayude. Hace falta un nombre para esos circuitos que no son ni procesador ni memoria.',
  definicion:
    'Circuito que hace un trabajo por su cuenta, a la vez que el procesador, y que recibe órdenes y da resultados a través de unos [[registro-de-periferico|registros]].',
  frontera:
    'La palabra viene de los aparatos que se enchufaban alrededor del ordenador, y muchos de los de ahora están dentro del chip. El reloj del sistema del Cortex-M4 tiene registros y trabaja solo, así que se usa como un periférico, pero lo pone Arm con el núcleo y no el fabricante del chip.',
  falsosAmigos: [
    {
      palabra: 'periférico',
      idioma: 'es',
      aclaracion:
        'En una tienda, un periférico es un ratón, un teclado o una impresora. En un microcontrolador es un bloque del propio chip, como el puerto serie al que se conecta ese ratón.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-de-periferico',
      vinculo: 'se-implementa-con',
      explicacion: 'El programa no llega al circuito más que por ellos: escribe órdenes y lee qué ha pasado.',
    },
    {
      termino: 'mmio',
      vinculo: 'presupone',
      explicacion:
        'En los chips de este capítulo, a un periférico se llega leyendo y escribiendo direcciones, como si fuera memoria.',
    },
  ],
  citas: [
    { recurso: 'brown-2016-discovering-stm32', lugar: 'p. 41 y 42' },
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.2.3, tabla 2-11' },
  ],
});
