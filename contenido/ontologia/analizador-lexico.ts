import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analizador-lexico',
  nombre: 'analizador léxico',
  ingles: 'lexer',
  variantes: ['analizadores léxicos', 'lexer', 'lexers', 'scanner', 'análisis léxico'],
  necesidad:
    'Un programa llega como una fila de caracteres. Alguien tiene que decidir dónde acaba cada palabra antes de averiguar qué dice la frase.',
  definicion:
    'La parte de un [[compilador]] que parte el texto en [[token|fichas]] y descarta los espacios y los comentarios. En cada punto coge la ficha más larga que encaje.',
  frontera:
    'No sabe si las fichas están en un orden correcto. En C necesita ayuda en un caso, porque un nombre puede ser un tipo si antes ha pasado por un `typedef`.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'automata-finito',
      vinculo: 'se-implementa-con',
      explicacion:
        'Con un autómata finito para todas las reglas a la vez, calculado por una herramienta o escrito a mano con un `switch`.',
    },
    {
      termino: 'expresion-regular',
      vinculo: 'presupone',
      explicacion: 'Cada clase de ficha se describe con una expresión regular.',
    },
  ],
  citas: [
    { recurso: '06-2021-nystrom-crafting-interpreters-04-scanning', lugar: '§4.7' },
    { recurso: '06-2012-stanford-cs143-04-lexical-analysis', lugar: 'pág. 4' },
  ],
});
