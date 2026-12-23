import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bellman-ford',
  nombre: 'Bellman-Ford',
  ingles: 'Bellman–Ford',
  variantes: ['algoritmo de Bellman-Ford', 'algoritmo de Bellman y Ford'],
  necesidad:
    'Si alguna arista cuesta menos que cero, el vértice más cercano todavía puede mejorar, y no hay por dónde empezar a cerrar.',
  definicion:
    'Relaja todas las aristas, y vuelve a empezar, hasta que en una pasada no cambia nada. Con n vértices bastan n − 1 pasadas.',
  frontera:
    'Si en la número n todavía cambia algo, hay un ciclo negativo y no existe ningún camino mínimo que encontrar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'relajacion',
      vinculo: 'presupone',
      explicacion: 'No hace otra cosa.',
    },
    {
      termino: 'algoritmo-de-dijkstra',
      vinculo: 'alternativa-a',
      explicacion: 'Es mucho más lento y admite costes negativos.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch04',
      lugar: 'pp. 128 y 129',
    },
    {
      recurso: 'mit-6006-2020-lec13',
      lugar: 'p. 1',
    },
  ],
});
