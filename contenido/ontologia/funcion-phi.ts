import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-phi',
  nombre: 'función φ',
  ingles: 'phi function',
  variantes: ['funciones φ', 'phi node', 'phi nodes', 'nodo phi', 'nodos phi'],
  necesidad:
    'En la forma SSA cada asignación estrena nombre. Al final de un `if` puede haber dos nombres para lo que era una sola variable, y la línea siguiente tiene que leer uno.',
  definicion:
    'Una instrucción que va al principio de un bloque y le da a un nombre nuevo uno de varios valores, según el bloque del que se venga. Tiene una casilla por cada predecesor. Todas las de un mismo bloque se leen a la vez.',
  frontera:
    'No es una función de las que se llaman, porque su resultado depende del camino y no solo de sus argumentos. Ningún procesador corriente la tiene, y antes de generar código se cambia por copias en los bloques anteriores.',
  falsosAmigos: [
    {
      palabra: 'conditional move',
      idioma: 'en',
      aclaracion:
        'Un movimiento condicional es una instrucción de la máquina que elige según una condición, sin saltos. Una φ elige según el salto que ya se ha hecho.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'forma-ssa',
      vinculo: 'parte-de',
      explicacion: 'Es la pieza que hace posible un solo nombre por asignación cuando se juntan dos caminos.',
    },
    {
      termino: 'frontera-de-dominancia',
      vinculo: 'presupone',
      explicacion: 'El método de Cytron y otros coloca las φ con ella. El de Braun y otros no la necesita.',
    },
    {
      termino: 'movimiento-condicional',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una φ con dos valores sencillos puede acabar convertida en un movimiento condicional, y entonces desaparece el salto.',
    },
  ],
  citas: [
    { recurso: '06-2015-rastello-et-al-static-single-assignment-book', lugar: '§1.2, p. 7 y 8' },
    { recurso: '06-1991-cytron-et-al-efficiently-computing-ssa', lugar: 'p. 458' },
    {
      recurso: '06-2014-cmu-15411-pfenning-06-static-single-assignment',
      lugar: '§8, p. L6.14',
    },
  ],
});
