import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recorrido-en-anchura',
  nombre: 'recorrido en anchura',
  ingles: 'breadth-first search',
  variantes: ['BFS', 'breadth-first search', 'búsqueda en anchura', 'recorridos en anchura', 'en anchura'],
  necesidad:
    'Se quiere saber a cuántos pasos está cada sitio, y si se avanza por un camino cualquiera se llega dando un rodeo.',
  definicion:
    'Recorrido de un grafo que visita primero los vecinos del origen, luego los vecinos de esos, y así por niveles.',
  frontera: 'Da los caminos con menos aristas. Si unas cuestan más que otras hace falta otro algoritmo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo',
      vinculo: 'presupone',
      explicacion: 'Se recorre uno.',
    },
    {
      termino: 'recorrido-en-profundidad',
      vinculo: 'se-distingue-de',
      explicacion: 'Saca primero el último que ha entrado, y no da distancias.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6006-2020-lec10',
      lugar: 'p. 1',
    },
    {
      recurso: 'mit-6172-2018-lec22',
      lugar: 'p. 20',
    },
  ],
});
