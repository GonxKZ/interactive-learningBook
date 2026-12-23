import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bucle-de-juego',
  nombre: 'bucle de juego',
  ingles: 'game loop',
  variantes: ['bucle del juego', 'main loop', 'bucle principal'],
  necesidad:
    'Un programa que espera a que alguien haga algo se queda quieto si nadie toca nada. En un juego el mundo tiene que seguir moviéndose, y hay que ver cómo se mueve.',
  definicion:
    'Bucle que, mientras dura la partida, lee la entrada sin esperar, avanza el estado del mundo y lo dibuja. A cada vuelta se la llama fotograma.',
  frontera:
    'Que haya un `while` en el código no es lo que lo define. En un navegador o en un teléfono el bucle es de la plataforma, y el programa solo tiene una función a la que llaman en cada imagen. Y en una vuelta puede no avanzar el mundo, o avanzar varios pasos.',
  falsosAmigos: [
    {
      palabra: 'bucle de eventos',
      idioma: 'es',
      aclaracion:
        'El de un editor o un servidor. Pide el siguiente suceso y se queda dormido hasta que hay uno.',
    },
    {
      palabra: 'frame',
      idioma: 'en',
      aclaracion:
        'Aquí es un fotograma. En una pila de llamadas, *stack frame* es el marco de una función, y no tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paso-de-tiempo-fijo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El bucle dice cuándo se avanza y se dibuja. El paso fijo es una de las maneras de decidir cuánto.',
    },
  ],
  citas: [
    { recurso: '15_lib_2014_nystrom_gpp_game_loop', lugar: '«The Pattern»' },
    { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'd_main.c, D_DoomLoop' },
  ],
});
