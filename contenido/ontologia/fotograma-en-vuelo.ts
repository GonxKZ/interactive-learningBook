import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fotograma-en-vuelo',
  nombre: 'fotograma en vuelo',
  ingles: 'frame in flight',
  variantes: ['fotogramas en vuelo', 'frames in flight'],
  necesidad:
    'Si la CPU prepara un fotograma y se queda mirando mientras la tarjeta gráfica lo dibuja, una de las dos está siempre parada.',
  definicion:
    'Fotograma que ya se ha empezado y todavía no ha terminado su última etapa. Puede haber varios a la vez, cada uno en una etapa distinta.',
  frontera:
    'Tener más en vuelo no hace más rápida ninguna etapa. Llena los huecos entre ellas y retrasa lo que se ve respecto a los mandos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'presupone',
      explicacion:
        'Con más fotogramas en vuelo pasa más tiempo entre que se leen los mandos y sale la imagen.',
    },
  ],
  citas: [
    { recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers', lugar: 'pp. 57–60 y 68' },
    { recurso: '15_lib_2024_overvoorde_vulkan_tutorial_complete_book', lugar: 'p. 104' },
  ],
});
