import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'componente-fuertemente-conexa',
  nombre: 'componente fuertemente conexa',
  ingles: 'strongly connected component',
  variantes: [
    'componentes fuertemente conexas',
    'SCC',
    'strongly connected component',
    'strongly connected components',
  ],
  necesidad:
    'En un grafo dirigido se puede llegar a un sitio y no poder volver. Interesa saber entre cuáles se va y se viene.',
  definicion:
    'Grupo de vértices de un grafo dirigido, tan grande como se pueda, en el que desde cualquiera se llega a cualquier otro.',
  frontera:
    'Cada vértice está en un grupo y solo en uno, aunque sea él solo. Entre dos grupos se puede pasar en un sentido como mucho.',
  falsosAmigos: [
    {
      palabra: 'componente conexa',
      idioma: 'es',
      aclaracion:
        'Lo mismo cuando las aristas valen en los dos sentidos. Ahí, si se puede ir, se puede volver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recorrido-en-profundidad',
      vinculo: 'se-implementa-con',
      explicacion: 'Con dos, uno de ellos sobre el grafo dado la vuelta.',
    },
    {
      termino: 'grafo',
      vinculo: 'parte-de',
      explicacion: 'Las de un grafo se reparten todos sus vértices.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch03',
      lugar: 'pp. 102 a 104',
    },
  ],
});
