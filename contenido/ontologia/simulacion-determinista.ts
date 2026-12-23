import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'simulacion-determinista',
  nombre: 'simulación determinista',
  ingles: 'deterministic simulation',
  variantes: ['simulaciones deterministas'],
  necesidad:
    'Para repetir una partida grabada, o para que dos ordenadores jueguen la misma mandándose solo las teclas, no basta con que los resultados se parezcan.',
  definicion:
    'Simulación en la que el mismo estado inicial y las mismas entradas, en los mismos pasos, dan siempre el mismo estado, con todos sus bits iguales.',
  frontera:
    'Tener la misma semilla no basta. También tienen que coincidir el orden de las operaciones con decimales, el orden en que se recorren los objetos y, si el compilador puede juntar o reordenar cuentas, el propio programa. Una simulación puede ser determinista en un ordenador y no serlo entre dos distintos.',
  falsosAmigos: [
    {
      palabra: 'autómata determinista',
      idioma: 'es',
      aclaracion:
        'Un autómata determinista tiene un solo paso posible desde cada estado. Aquí se habla de un programa que da el mismo resultado cada vez.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paso-de-tiempo-fijo',
      vinculo: 'presupone',
      explicacion: 'Si lo que dura cada paso depende del reloj, dos ejecuciones no hacen las mismas cuentas.',
    },
    {
      termino: 'lockstep',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la manera de jugar en red que se apoya en ella.',
    },
  ],
  citas: [
    { recurso: '15_lib_2014_nystrom_gpp_game_loop', lugar: '«One small step, one giant step»' },
    {
      recurso: '15_gui_2009_fiedler_what_every_programmer_needs_to_know_game_networking',
      lugar: '«Peer-to-Peer Lockstep»',
    },
  ],
});
