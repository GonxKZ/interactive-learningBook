import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo-de-dijkstra',
  nombre: 'algoritmo de Dijkstra',
  ingles: "Dijkstra's algorithm",
  variantes: ['Dijkstra', "Dijkstra's algorithm"],
  necesidad:
    'Se puede relajar en cualquier orden, y con uno malo se vuelve muchas veces sobre las mismas aristas.',
  definicion:
    'Busca caminos mínimos cerrando los vértices del más cercano al más lejano. Al cerrar uno relaja las aristas que salen de él, y ya no lo vuelve a tocar.',
  frontera:
    'Hace falta que ninguna arista cueste menos que cero. Con una negativa puede cerrar un vértice antes de tiempo, y no avisa.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'relajacion',
      vinculo: 'presupone',
      explicacion: 'Lo que decide es en qué orden se hace.',
    },
    {
      termino: 'cola-de-prioridad',
      vinculo: 'se-implementa-con',
      explicacion: 'De ella sale el siguiente vértice que hay que cerrar.',
    },
    {
      termino: 'recorrido-en-anchura',
      vinculo: 'se-distingue-de',
      explicacion: 'Hace lo mismo cuando todas las aristas cuestan igual, y le basta una cola corriente.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6006-2020-lec13',
      lugar: 'pp. 2 a 4',
    },
    {
      recurso: 'dijkstra-1959-graphs',
      lugar: 'pp. 270 y 271',
    },
  ],
});
