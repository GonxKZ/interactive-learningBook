import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'frontera-de-dominancia',
  nombre: 'frontera de dominancia',
  ingles: 'dominance frontier',
  variantes: ['fronteras de dominancia', 'dominance frontier', 'dominance frontiers'],
  necesidad:
    'Si un bloque cambia una variable, hay que saber en qué bloques se junta ese valor con otro que ha llegado por otro camino. Comparar todos los caminos de dos en dos cuesta demasiado.',
  definicion:
    'La frontera de un bloque A son los bloques B a los que se llega desde algún bloque dominado por A sin que A los domine estrictamente, es decir, sin que A domine a B siendo distinto de él.',
  frontera:
    'El propio bloque puede estar en su frontera, y es lo que le pasa a la cabecera de un bucle. Para colocar las φ no basta con la frontera de los bloques que asignan la variable. Hay que añadir la frontera de los que reciben una φ, y así hasta que no aparezca ninguno nuevo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dominancia',
      vinculo: 'presupone',
      explicacion: 'Se define con ella y se calcula subiendo por el árbol de dominadores.',
    },
    {
      termino: 'funcion-phi',
      vinculo: 'se-distingue-de',
      explicacion: 'La frontera dice en qué bloques poner una φ. La φ es la instrucción que se pone.',
    },
  ],
  citas: [
    { recurso: '06-1991-cytron-et-al-efficiently-computing-ssa', lugar: 'p. 452 y 455' },
    { recurso: '06-2001-cooper-harvey-kennedy-simple-fast-dominance', lugar: 'p. 9, figura 5' },
    { recurso: '06-2020-cornell-cs6120-lesson-05-global-analysis-dominance', lugar: '«Dominators»' },
  ],
});
