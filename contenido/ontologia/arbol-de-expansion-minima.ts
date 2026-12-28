import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-de-expansion-minima',
  nombre: 'árbol de expansión mínima',
  ingles: 'minimum spanning tree',
  variantes: ['árboles de expansión mínima', 'árbol recubridor mínimo', 'MST', 'minimum spanning tree'],
  necesidad:
    'Hay que unir unos cuantos sitios gastando lo menos posible, y no hace falta que dos estén unidos por el camino más corto.',
  definicion:
    'De un grafo con pesos, las aristas que dejan todos los vértices unidos y suman lo menos posible.',
  frontera:
    'No tiene ciclos, y con n vértices son n − 1 aristas. Entre dos de ellos, el camino por el árbol puede ser mucho más largo que el mejor.',
  falsosAmigos: [
    {
      palabra: 'árbol de caminos mínimos',
      idioma: 'es',
      aclaracion:
        'El que sale de juntar el mejor camino desde un vértice a cada uno de los demás. Casi nunca es el mismo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo',
      vinculo: 'parte-de',
      explicacion: 'Son algunas de sus aristas.',
    },
    {
      termino: 'union-find',
      vinculo: 'se-implementa-con',
      explicacion: 'Kruskal lo usa para saber si una arista cerraría un ciclo.',
    },
    {
      termino: 'cola-de-prioridad',
      vinculo: 'se-implementa-con',
      explicacion: 'Prim la usa para sacar la arista más corta.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch05',
      lugar: 'pp. 139 y 140',
    },
    {
      recurso: 'mit-6046j-2015-lec12',
      lugar: 'p. 1',
    },
  ],
});
