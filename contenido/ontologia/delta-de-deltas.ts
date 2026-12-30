import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'delta-de-deltas',
  nombre: 'diferencia de diferencias',
  ingles: 'delta of delta',
  variantes: ['delta de deltas', 'diferencias de diferencias'],
  necesidad:
    'Una medida que se toma cada minuto lleva una hora, que ocupa lo mismo que la medida, y casi no dice nada que no se supiera.',
  definicion:
    'Lo que va de una distancia a la siguiente. Si las medidas llegan cada 60 segundos sale cero, y con un bit está dicho.',
  frontera:
    'Compensa cuando los puntos llegan con regularidad. Si llegan cuando quieren, hacen falta casi todos los bits.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'zigzag',
      vinculo: 'se-distingue-de',
      explicacion:
        'Zigzag dobla los números pequeños para que los negativos ocupen poco. Aquí lo que se busca es que salgan ceros.',
    },
  ],
  citas: [{ recurso: '16_pap_2015_pelkonen_gorilla_time_series_database_vldb', lugar: '§4.1.1, p. 5' }],
});
