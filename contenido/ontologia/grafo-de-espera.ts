import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grafo-de-espera',
  nombre: 'grafo de espera',
  ingles: 'wait-for graph',
  variantes: ['wait-for graph', 'grafo de esperas'],
  necesidad:
    'Con dos hilos y dos cerrojos se ve a simple vista quién espera a quién. Con treinta hace falta apuntarlo de una manera que se pueda recorrer.',
  definicion:
    'Dibujo con los hilos y los cerrojos en el que una flecha va de cada cerrojo al hilo que lo tiene, y de cada hilo al cerrojo que espera.',
  frontera:
    'Es la foto de un momento. Que no haya una vuelta ahora no dice que no la vaya a haber después. Para eso se mira en qué orden se piden los cerrojos, que es otro grafo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'interbloqueo',
      vinculo: 'se-distingue-de',
      explicacion: 'El interbloqueo es una vuelta cerrada en este grafo.',
    },
  ],
  citas: [{ recurso: 'mckenney-2026-perfbook', lugar: '§7.1.1 y figura 7.3, p. 119 del PDF' }],
});
