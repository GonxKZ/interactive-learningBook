import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ordenacion-externa',
  nombre: 'ordenación externa',
  ingles: 'external sorting',
  variantes: ['ordenaciones externas', 'external sorting', 'external sort'],
  necesidad:
    'Hay que ordenar un archivo más grande que la memoria, y leer un bloque del disco cuesta más que miles de comparaciones.',
  definicion:
    'Manera de ordenar datos que no caben en memoria. Se leen a trozos que sí caben, cada uno se ordena y se escribe, y después se mezclan muchos trozos a la vez teniendo en memoria un bloque de cada uno.',
  frontera: 'Se diseña para mover pocos bloques. Cuántas comparaciones haga importa mucho menos.',
  falsosAmigos: [
    {
      palabra: 'memoria externa',
      idioma: 'es',
      aclaracion: 'No hace falta un disco aparte. Es cualquier memoria que esté lejos y se lea por bloques.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'modelo-de-memoria-externa',
      vinculo: 'presupone',
      explicacion: 'Dice qué se cuenta, que son los bloques que van y vienen.',
    },
    {
      termino: 'mergesort',
      vinculo: 'se-implementa-con',
      explicacion: 'Mezcla muchos trozos a la vez en lugar de dos.',
    },
    {
      termino: 'cola-de-prioridad',
      vinculo: 'se-implementa-con',
      explicacion: 'Guarda el primero de cada trozo y da el menor.',
    },
  ],
  citas: [
    {
      recurso: 'mehlhorn-sanders-2007-toolbox',
      lugar: 'pp. 119 y 120',
    },
    {
      recurso: 'dpv-2006-ch02',
      lugar: 'p. 66',
    },
  ],
});
