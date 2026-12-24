import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bucle-de-paso-de-rejilla',
  nombre: 'bucle de paso de rejilla',
  ingles: 'grid-stride loop',
  variantes: ['paso de rejilla', 'grid-stride loop'],
  necesidad:
    'Si a cada dato le toca un hilo, el tamaño de la rejilla sale de los datos y no se puede elegir.',
  definicion:
    'Bucle dentro de un kernel en el que cada hilo empieza en su número y salta tantos datos como hilos hay en toda la rejilla. Funciona con cualquier número de bloques.',
  frontera:
    'Reparte los datos salteados. Si a cada hilo le conviene un trozo seguido, hay que repartir de otra manera.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'rejilla',
      vinculo: 'presupone',
      explicacion: 'El salto son los bloques por los hilos de cada uno.',
    },
  ],
  citas: [{ recurso: '17-2017-harris-even-easier-cuda', lugar: 'código de add_grid.cu' }],
});
