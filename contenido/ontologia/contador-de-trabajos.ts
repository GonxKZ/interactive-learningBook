import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contador-de-trabajos',
  nombre: 'contador de trabajos',
  ingles: 'job counter',
  variantes: ['contadores de trabajos', 'job counter'],
  necesidad: 'Quien lanza cien trabajos necesita saber cuándo han acabado todos, y le da igual en qué orden.',
  definicion:
    'Número que empieza valiendo los trabajos que se lanzan juntos y al que cada uno le resta uno al terminar. Cuando llega a cero, quien lo esperaba puede seguir.',
  frontera:
    'Dice que han terminado, y no si ha ido bien ni qué han calculado. Los resultados los deja cada trabajo donde le hayan dicho.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sistema-de-trabajos',
      vinculo: 'parte-de',
      explicacion: 'Es su manera de esperar, y en algunos la única que hay entre trabajos.',
    },
    {
      termino: 'barrera-de-memoria',
      vinculo: 'presupone',
      explicacion:
        'Quien ve el cero tiene que ver también lo que escribieron los trabajos, y de eso se encarga el orden de las operaciones atómicas.',
    },
  ],
  citas: [{ recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers', lugar: 'pp. 7, 12–18' }],
});
