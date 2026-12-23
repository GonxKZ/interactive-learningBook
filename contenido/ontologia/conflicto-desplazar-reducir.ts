import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conflicto-desplazar-reducir',
  nombre: 'conflicto de desplazar y reducir',
  ingles: 'shift/reduce conflict',
  variantes: [
    'conflictos de desplazar y reducir',
    'conflicto de desplazamiento y reducción',
    'shift/reduce conflict',
    'conflicto shift/reduce',
  ],
  necesidad:
    'En cada estado y con cada ficha, la tabla de un analizador LR tiene que decir una sola cosa. Al construirla pueden salir dos, y hay que saber qué quiere decir.',
  definicion:
    'Una casilla de la tabla de un analizador [[analisis-ascendente|ascendente]] en la que caben dos acciones. Con la misma ficha se puede acabar una regla que ya está entera o seguir con otra que va por la mitad.',
  frontera:
    'No quiere decir que la [[gramatica|gramática]] sea ambigua. Puede serlo, o puede que el método no recuerde lo suficiente, y entonces desaparece con otro método u otras reglas. Tampoco es un error al leer un texto. Sale antes, al construir la tabla.',
  falsosAmigos: [
    {
      palabra: 'conflicto',
      idioma: 'es',
      aclaracion:
        'En un control de versiones, como Git, es otra cosa. Dos cambios han tocado las mismas líneas de un archivo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'generador-de-analizadores',
      vinculo: 'presupone',
      explicacion: 'Es quien lo encuentra. Yacc avisa y desplaza.',
    },
    {
      termino: 'precedencia',
      vinculo: 'se-distingue-de',
      explicacion:
        'Dar fuerzas a los operadores es una manera de resolverlo. La fuerza dice cuál de las dos acciones queda en la casilla.',
    },
  ],
  citas: [
    { recurso: '06-1975-johnson-yacc-yet-another-compiler-compiler', lugar: '§5 y §6' },
    { recurso: '06-2012-stanford-cs143-10-bottom-up-parsing', lugar: 'pág. 3 y 4' },
  ],
});
