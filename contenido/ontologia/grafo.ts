import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grafo',
  nombre: 'grafo',
  ingles: 'graph',
  variantes: ['grafos', 'grafo dirigido', 'grafos dirigidos', 'graph'],
  necesidad:
    'En un plano de calles, en unas páginas con enlaces y en unos archivos que se hacen con otros se pregunta lo mismo. A dónde se llega desde aquí, y por dónde.',
  definicion:
    'Un conjunto de cosas, los vértices, y otro de uniones entre dos de ellas, las aristas. Si las aristas solo valen en un sentido, el grafo es dirigido.',
  frontera:
    'Solo dice quién está unido con quién. Dónde se dibuja cada vértice da igual, y el mismo grafo se puede pintar de mil maneras.',
  falsosAmigos: [
    {
      palabra: 'gráfico',
      idioma: 'es',
      aclaracion: 'Un dibujo de unos números, con sus ejes. En inglés, «graph» se usa para las dos cosas.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [
    {
      recurso: 'mit-6172-2018-lec22',
      lugar: 'p. 3 y 4',
    },
    {
      recurso: 'dpv-2006-ch03',
      lugar: 'pp. 91 y 92',
    },
  ],
});
