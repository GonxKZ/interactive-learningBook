import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bit',
  nombre: 'bit',
  ingles: 'bit',
  variantes: ['bits', 'cifra binaria', 'cifras binarias'],
  necesidad:
    'Una pieza que solo puede estar de dos maneras guarda algo, aunque sea poco, y hay que poder decir cuánto. Con esa unidad se mide lo mismo un relé, una memoria y un mensaje.',
  definicion:
    'Una cifra binaria, 0 o 1. Es lo que guarda una pieza con dos posiciones estables, y `n` de ellos distinguen 2ⁿ casos.',
  frontera:
    'Un bit no dice de qué habla. El mismo grupo de bits es un número, una letra o varios interruptores según quién lo lea.',
  falsosAmigos: [
    {
      palabra: 'bit de información',
      idioma: 'es',
      aclaracion:
        'En la teoría de Shannon, el bit mide cuánta información trae un mensaje, y puede no ser un número entero: una cifra decimal elegida al azar trae unos 3,32. Guardarla ocupa cuatro bits, porque los huecos van enteros.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'byte',
      vinculo: 'parte-de',
      explicacion: 'La memoria se numera por bytes. A un bit se llega a través del byte que lo contiene.',
    },
    {
      termino: 'sistema-binario',
      vinculo: 'presupone',
      explicacion: 'Para que una fila de bits sea un número hace falta que cada lugar tenga un peso.',
    },
  ],
  citas: [
    { recurso: 'shannon-1948-mathematical-theory-communication', lugar: 'págs. 1 y 2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.6' },
  ],
});
