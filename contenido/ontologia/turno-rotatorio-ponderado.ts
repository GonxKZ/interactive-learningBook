import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'turno-rotatorio-ponderado',
  nombre: 'turno rotatorio con pesos',
  ingles: 'weighted round robin',
  variantes: ['turno rotatorio ponderado', 'turnos con pesos'],
  necesidad:
    'Dándole a cada servidor el mismo número de peticiones, el más lento acaba gastando el doble de procesador que el más rápido.',
  definicion:
    'Reparto por turnos en el que a unos les toca más a menudo que a otros. Los pesos salen de lo que dice cada servidor en sus respuestas, cuántas peticiones contesta, cuántas le fallan y cuánto procesador gasta.',
  frontera:
    'El peso se calcula con lo que ha pasado hace un momento. Una petición muy cara que llega de golpe no la ve venir nadie.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [
    { recurso: '16_lib_2016_google_sre_20_load_balancing_datacenter', lugar: '«Weighted Round Robin»' },
  ],
});
