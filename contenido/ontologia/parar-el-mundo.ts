import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'parar-el-mundo',
  nombre: 'parar el mundo',
  ingles: 'stop-the-world',
  variantes: ['se para el mundo', 'stop-the-world', 'stop the world', 'STW'],
  necesidad:
    'Si el programa cambia las referencias mientras alguien las sigue, el recorrido puede saltarse un objeto que hace falta.',
  definicion: 'Detener todos los hilos del programa mientras trabaja el recolector.',
  frontera:
    'Se paran los hilos del programa, no el ordenador ni los del recolector, que en esa pausa pueden ser muchos. Los recolectores que trabajan a la vez que el programa también paran, durante menos tiempo.',
  falsosAmigos: [
    {
      palabra: 'bloqueo',
      idioma: 'es',
      aclaracion:
        'Un hilo bloqueado espera a otro y no se sabe cuánto. Aquí se paran todos a la vez, y los pone en marcha el recolector al acabar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'mutador', vinculo: 'presupone', explicacion: 'Es quien se para.' },
    {
      termino: 'marcado-y-barrido',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que se suele hacer durante la pausa.',
    },
  ],
  citas: [
    { recurso: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc', lugar: 'EWD520-2' },
    { recurso: '06-2021-nystrom-crafting-interpreters-26-garbage-collection', lugar: '§26.6.1' },
  ],
});
