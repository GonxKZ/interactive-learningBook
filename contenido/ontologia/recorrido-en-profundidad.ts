import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recorrido-en-profundidad',
  nombre: 'recorrido en profundidad',
  ingles: 'depth-first search',
  variantes: [
    'DFS',
    'depth-first search',
    'búsqueda en profundidad',
    'recorridos en profundidad',
    'en profundidad',
  ],
  necesidad:
    'Hay que saber si de un sitio se vuelve al mismo, o qué tiene que ir delante de qué, y para eso no sirven las distancias.',
  definicion:
    'Recorrido de un grafo que sigue por el primer vecino que no se ha visto hasta que no queda ninguno, y entonces vuelve al anterior y prueba con el siguiente.',
  frontera:
    'El camino por el que llega a un vértice no tiene por qué ser el más corto. Lo que da es cuándo se entra en cada uno y cuándo se sale.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pila',
      vinculo: 'se-implementa-con',
      explicacion: 'Guarda en ella por dónde iba, o deja que lo hagan las llamadas.',
    },
    {
      termino: 'recorrido-en-anchura',
      vinculo: 'se-distingue-de',
      explicacion: 'Va por niveles y da distancias.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6006-2020-lec10',
      lugar: 'p. 2',
    },
    {
      recurso: 'dpv-2006-ch03',
      lugar: 'pp. 96 a 98',
    },
  ],
});
