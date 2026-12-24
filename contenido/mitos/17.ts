import { definirMito } from '#dominio/mitos/mito.ts';

/**
 * En la fila de dos hilos van primero las dos pilas y después las dos colas, sin cerrojos y con uno. Sin ellos cuesta
 * unas 470 sumas y con uno, unas 130. El corte está en 300.
 */
const POCO = '(?:\\d{2}|[12]\\d{2})';
const MUCHO = '[3-9]\\d{2}';
const conDosHilos = (colas: string) =>
  ({ clase: 'exito', salida: { patron: `\\n +2 +\\d+ +\\d+ +${colas}\\n` } }) as const;

export default definirMito({
  id: 17,
  creencia: 'Si le quitas los cerrojos a una estructura, irá más rápida.',
  porQueConvence:
    'Los cerrojos hacen esperar, y quien ha visto un programa parado en uno se acuerda. Además el nombre, sin cerrojos, parece decir que lo que estorbaba ya no está.',
  reto: {
    situacion:
      'Dos colas que hacen lo mismo. Una es la de Michael y Scott, sin ningún cerrojo. La otra es un array que da la vuelta, con un cerrojo que gira. Los hilos no hacen otra cosa que meter un número y sacar otro, cien veces, todos a la vez.',
    pregunta: 'Con dos hilos, ¿cuál cuesta menos por cada pareja de meter y sacar?',
    opciones: [
      {
        texto: 'La que no tiene cerrojos',
        razonamiento:
          'Es verdad que en ella nadie espera a que otro suelte nada. Pero los dos hilos siguen queriendo la misma línea de caché, y ahora la piden más veces.',
        ocurriria: conDosHilos(`${POCO} +${MUCHO}`),
      },
      {
        texto: 'Más o menos lo mismo',
        razonamiento:
          'Sería así si las dos hicieran el mismo número de operaciones atómicas, como pasa en la pila.',
        ocurriria: conDosHilos(`(?:${POCO} +${POCO}|${MUCHO} +${MUCHO})`),
      },
      {
        texto: 'La del cerrojo',
        razonamiento:
          'Coger el cerrojo es una operación atómica, y con él en la mano todo lo demás son lecturas y escrituras corrientes.',
        ocurriria: conDosHilos(`${MUCHO} +${POCO}`),
      },
    ],
  },
  contraejemplo: {
    ejemplo: 'sin-cerrojos/competir',
    paso: 'competir',
    archivo: 'competir.cpp',
  },
  queHaPasado:
    'En la cola sin cerrojos, meter y sacar un número son cinco operaciones de comparar e intercambiar, en varias líneas de caché que los dos hilos se quitan uno a otro. Las que fallan han traído la línea para nada. Con el cerrojo son dos operaciones atómicas sobre una sola línea, y quien la tiene hace su trabajo entero.',
  verdad:
    'Una estructura sin cerrojos promete que un hilo parado no para a los demás. La velocidad depende de cuántas líneas de caché se mueven, y eso hay que medirlo.',
  dondeSeRompe:
    'En pensar que lo que cuesta es esperar. Con mucha competencia cuesta que la línea vaya de un núcleo a otro, y va igual con cerrojo que sin él.',
  citas: [
    { recurso: 'herlihy-2003-obstruction-free', lugar: 'p. 1' },
    { recurso: 'michael-scott-1996-queues', lugar: '§4 y §5, pp. 6 a 8' },
  ],
});
