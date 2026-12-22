import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puerta-logica',
  nombre: 'puerta lógica',
  ingles: 'logic gate',
  variantes: ['puertas lógicas', 'logic gate'],
  necesidad:
    'Nadie diseña un procesador pensando en sus transistores de uno en uno. Hace falta una pieza que se pueda usar sabiendo solo qué contesta, sin volver a mirar cómo está hecha.',
  definicion:
    'Circuito con una o varias entradas y una salida, cada una con un bit, que pone en la salida lo que dice una tabla fija para cada combinación de las entradas.',
  frontera:
    'La tabla dice lo que sale cuando el circuito se ha quedado quieto. Mientras una entrada está cambiando, la salida puede pasar por valores que no están en la tabla. Y una puerta estropeada puede quedarse con la salida al aire y contestar lo que contestó la vez anterior.',
  falsosAmigos: [
    {
      palabra: 'puerta',
      idioma: 'es',
      aclaracion:
        'También se llama puerta al terminal que gobierna un transistor. Aquí a ese terminal se le llama mando, y puerta es siempre el circuito que calcula.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tabla-de-verdad',
      vinculo: 'presupone',
      explicacion: 'Dos puertas con la misma tabla son intercambiables, estén hechas como estén.',
    },
    {
      termino: 'transistor',
      vinculo: 'se-implementa-con',
      explicacion: 'En un chip CMOS, dos por cada entrada en las puertas NO, NAND y NOR.',
    },
  ],
  citas: [
    { recurso: 'dive-into-systems-2020-c5-gates', lugar: '§5.3' },
    { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.2' },
  ],
});
