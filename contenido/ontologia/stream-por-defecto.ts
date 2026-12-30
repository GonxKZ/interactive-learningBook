import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'stream-por-defecto',
  nombre: 'stream por defecto',
  ingles: 'default stream',
  variantes: ['default stream', 'null stream', 'stream 0', 'stream nulo'],
  necesidad:
    'Los primeros programas de CUDA no decían en qué cola iba cada cosa, y todo tenía que hacerse en el orden en que estaba escrito.',
  definicion:
    'El [[stream-cuda|stream]] en el que cae lo que no dice ninguno. El de siempre espera a que acabe lo que haya en los demás, y los demás lo esperan a él. Desde CUDA 7 se puede pedir otro, uno por cada hilo de la CPU, que no espera a nadie.',
  frontera:
    'Los streams que se crean con `cudaStreamNonBlocking` no entran en ese trato. El nombre engaña, porque no tiene que ver con que la CPU se quede parada o no.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'stream-cuda',
      vinculo: 'es-un',
      explicacion: 'Es uno más, con la diferencia de que se pone en orden con todos los otros.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.5.6' },
    { recurso: '17-2012-harris-overlap-data-transfers', lugar: '§The default stream' },
  ],
});
