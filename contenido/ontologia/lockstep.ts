import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lockstep',
  nombre: 'lockstep',
  ingles: 'lockstep',
  variantes: ['deterministic lockstep', 'lockstep determinista'],
  necesidad:
    'Un mundo con miles de soldados no cabe por la línea varias veces por segundo. Las teclas de ocho personas, sí.',
  definicion:
    'Manera de jugar en red en la que cada máquina tiene el mundo entero y solo se mandan las órdenes de los jugadores. Ninguna calcula un paso hasta tener las órdenes de todos para ese paso.',
  frontera:
    'Exige una simulación determinista y el mismo estado inicial. Todos van con el retraso del que tiene peor conexión, y quien llega tarde a la partida no puede entrar sin que alguien le mande el mundo entero.',
  falsosAmigos: [
    {
      palabra: 'dual-core lockstep',
      idioma: 'en',
      aclaracion:
        'En un microcontrolador de seguridad son dos núcleos que ejecutan lo mismo a la vez para comparar los resultados y descubrir una avería.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'simulacion-determinista',
      vinculo: 'presupone',
      explicacion:
        'Nadie manda resultados, así que cada máquina tiene que llegar por su cuenta a los mismos.',
    },
    {
      termino: 'prediccion-en-el-cliente',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con un servidor que decide, un cliente puede adelantarse y corregir. En lockstep hay que esperar.',
    },
  ],
  citas: [
    {
      recurso: '15_gui_2009_fiedler_what_every_programmer_needs_to_know_game_networking',
      lugar: '«Peer-to-Peer Lockstep»',
    },
    { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'd_net.c, «NETWORKING»' },
  ],
});
