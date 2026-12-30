import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'orden-topologico',
  nombre: 'orden topológico',
  ingles: 'topological order',
  variantes: ['órdenes topológicos', 'ordenación topológica', 'topological sort', 'topological order'],
  necesidad:
    'Para hacer unas cosas hacen falta otras, y hay que ponerlas en fila de manera que ninguna llegue antes que las que necesita.',
  definicion:
    'Orden de los vértices de un grafo dirigido en el que todas las aristas van de uno anterior a uno posterior.',
  frontera: 'Existe si el grafo no tiene ningún ciclo, y entonces suele haber varios.',
  falsosAmigos: [
    {
      palabra: 'topología',
      idioma: 'es',
      aclaracion: 'La rama de las matemáticas. De ella solo toma el nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recorrido-en-profundidad',
      vinculo: 'se-implementa-con',
      explicacion: 'Es el orden en que se sale de los vértices, del último al primero.',
    },
    {
      termino: 'grafo-de-dependencias',
      vinculo: 'presupone',
      explicacion: 'Es el que se suele querer ordenar.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6006-2020-lec10',
      lugar: 'p. 4',
    },
    {
      recurso: 'dpv-2006-ch03',
      lugar: 'pp. 100 y 101',
    },
  ],
});
