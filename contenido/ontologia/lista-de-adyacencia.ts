import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lista-de-adyacencia',
  nombre: 'lista de adyacencia',
  ingles: 'adjacency list',
  variantes: ['listas de adyacencia', 'adjacency list', 'adjacency lists'],
  necesidad:
    'Una tabla con todas las parejas posibles gasta casi todo su sitio en decir que no, porque cada vértice está unido con muy pocos.',
  definicion: 'Manera de guardar un grafo en la que cada vértice lleva la lista de sus vecinos.',
  frontera:
    'Ver los vecinos de uno cuesta lo que haya, y añadir otro es barato. Para saber si dos están unidos hay que recorrer una de las dos listas.',
  falsosAmigos: [
    {
      palabra: 'lista enlazada',
      idioma: 'es',
      aclaracion: 'No hace falta que lo sea. Un vector por vértice también es una lista de adyacencia.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo',
      vinculo: 'presupone',
      explicacion: 'Es una manera de guardarlo.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6172-2018-lec22',
      lugar: 'p. 14 y 16',
    },
    {
      recurso: 'dpv-2006-ch03',
      lugar: 'p. 92',
    },
  ],
});
