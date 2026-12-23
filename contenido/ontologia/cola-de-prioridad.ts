import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cola-de-prioridad',
  nombre: 'cola de prioridad',
  ingles: 'priority queue',
  variantes: ['colas de prioridad', 'priority queue', 'priority queues'],
  necesidad:
    'Van llegando cosas y hay que atender siempre la más urgente, que puede ser la última que ha llegado. Ordenarlas todas cada vez que llega una es demasiado trabajo.',
  definicion:
    'Conjunto al que se le añaden elementos y del que solo se puede sacar uno, el menor, o el mayor si se prefiere así. Con eso basta, y no hace falta que los demás estén en orden.',
  frontera:
    'Es una lista de lo que se puede pedir y no dice cómo se hace por dentro. Una lista sin ordenar es una cola de prioridad lenta. Y no sirve para buscar un elemento cualquiera.',
  falsosAmigos: [
    {
      palabra: 'cola',
      idioma: 'es',
      aclaracion: 'En una cola corriente sale el primero que llegó. Aquí da igual cuándo llegara cada uno.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No viene ninguna, y se escribe con un array.' },
    cpp: {
      como: '`std::priority_queue`, en `<queue>`. Da el mayor si no se le dice otra cosa.',
      codigo: 'std::priority_queue<int, std::vector<int>, std::greater<>> cola;',
    },
    java: { como: '`PriorityQueue`, que da el menor.', codigo: 'var cola = new PriorityQueue<Integer>();' },
    python: {
      como: 'El módulo `heapq`, que trabaja sobre una lista corriente y da el menor.',
      codigo: 'heapq.heappush(cola, 7)',
    },
    rust: { como: '`BinaryHeap`, que da el mayor.', codigo: 'let mut cola = BinaryHeap::new();' },
    cuda: { noExiste: 'No viene ninguna.' },
  },
  vecinos: [
    { termino: 'monticulo', vinculo: 'se-implementa-con', explicacion: 'Es lo que casi siempre hay dentro.' },
  ],
  citas: [{ recurso: 'mit-6006-2020-lec08', lugar: 'p. 1' }],
});
