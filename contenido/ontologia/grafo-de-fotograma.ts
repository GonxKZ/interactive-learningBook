import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grafo-de-fotograma',
  nombre: 'grafo del fotograma',
  ingles: 'frame graph',
  variantes: ['grafo de fotograma', 'grafos de fotograma', 'frame graph', 'render graph'],
  necesidad:
    'Con Vulkan es el motor quien reparte la memoria y pone las esperas. Si cada parte da sus órdenes por su cuenta, nadie sabe qué viene después ni qué se puede soltar.',
  definicion:
    'Descripción de un fotograma antes de pintarlo, con sus pases, sus texturas y quién lee y escribe cada una. A partir de ella se quita lo que sobra, se reparte la memoria y se ponen las barreras.',
  frontera: 'No sabe lo que tarda cada pase ni ve lo que un pase usa sin declararlo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo-de-dependencias',
      vinculo: 'es-un',
      explicacion: 'Aquí las tareas son pases, y lo que se pasan son texturas.',
    },
    { termino: 'pase-de-render', vinculo: 'presupone', explicacion: 'Son los nodos que hacen el trabajo.' },
  ],
  citas: [{ recurso: '15_pap_2017_odonnell_framegraph_frostbite_gdc', lugar: 'pp. 16, 19 y 26' }],
});
