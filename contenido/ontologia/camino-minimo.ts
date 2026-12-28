import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'camino-minimo',
  nombre: 'camino mínimo',
  ingles: 'shortest path',
  variantes: ['caminos mínimos', 'camino más corto', 'caminos más cortos', 'shortest path', 'shortest paths'],
  necesidad:
    'Entre dos sitios hay muchas maneras de ir, y se quiere la que menos cuesta en tiempo, en kilómetros o en batería.',
  definicion:
    'De todos los caminos de un vértice a otro, uno en el que la suma de lo que cuestan sus aristas es la menor posible.',
  frontera:
    'Puede haber varios que empaten. Y puede no haber ninguno, si no se llega o si hay un ciclo en el que cada vuelta sale más barata que la anterior.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo',
      vinculo: 'presupone',
      explicacion: 'Se busca en uno, con un coste en cada arista.',
    },
    {
      termino: 'arbol-de-expansion-minima',
      vinculo: 'se-distingue-de',
      explicacion: 'Une todos los vértices gastando lo menos posible, y no se fija en lo que hay entre dos.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6006-2020-lec13',
      lugar: 'p. 1',
    },
    {
      recurso: 'dijkstra-1959-graphs',
      lugar: 'p. 270',
    },
  ],
});
