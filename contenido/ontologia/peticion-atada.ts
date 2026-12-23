import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'peticion-atada',
  nombre: 'petición atada',
  ingles: 'tied request',
  variantes: ['peticiones atadas', 'tied request', 'tied requests'],
  necesidad:
    'Lo que más varía es el rato que una petición espera en la cola del servidor, y desde fuera no se sabe cuál es la cola que va más deprisa.',
  definicion:
    'Petición que se pone en la cola de dos servidores, y cada una sabe dónde está la otra. El que empieza primero avisa al otro para que quite la suya.',
  frontera: 'Las dos solo se hacen enteras si empiezan casi a la vez, antes de que lleguen los avisos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'peticion-cubierta',
      vinculo: 'se-distingue-de',
      explicacion:
        'La cubierta espera a ver si la primera tarda antes de mandar la segunda, y los servidores no saben nada el uno del otro.',
    },
  ],
  citas: [{ recurso: '16_pap_2013_dean_barroso_the_tail_at_scale_cacm', lugar: 'p. 5' }],
});
