import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dibujo-por-instancias',
  nombre: 'dibujo por instancias',
  ingles: 'instanced rendering',
  variantes: ['dibujar por instancias', 'instanced rendering', 'instancing'],
  necesidad:
    'Un bosque son miles de árboles iguales en sitios distintos, y pedirlos uno a uno gasta una orden en cada uno.',
  definicion:
    'Una sola orden que dibuja la misma malla muchas veces y coge, para cada copia, los datos que le tocan de un búfer.',
  frontera:
    'Todas las copias comparten la malla, el sombreador y las texturas. Lo que cambie de una a otra tiene que caber en los datos de la copia.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'llamada-de-dibujo', vinculo: 'es-un', explicacion: 'Es una sola, con muchas copias dentro.' },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 31, pp. 254–257' },
    { recurso: '15_lib_2014_nystrom_gpp_flyweight', lugar: '«A Thousand Instances»' },
  ],
});
