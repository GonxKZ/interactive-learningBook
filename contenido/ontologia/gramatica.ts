import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'gramatica',
  nombre: 'gramática',
  ingles: 'grammar',
  variantes: [
    'gramáticas',
    'grammar',
    'grammars',
    'gramática libre de contexto',
    'gramáticas libres de contexto',
  ],
  necesidad:
    'Dentro de una expresión puede haber otra, y dentro de esa, otra más. Para describirlo hace falta poder nombrar lo que se está describiendo.',
  definicion:
    'Una lista de reglas que dicen por qué se puede cambiar cada nombre. Una frase es correcta si se llega a ella desde el nombre inicial, haciendo cambios hasta que solo queden [[token|fichas]].',
  frontera:
    'Las de los lenguajes de programación son casi siempre libres de contexto, que quiere decir que cada regla cambia un solo nombre sin mirar lo que tiene al lado. Con una así no se puede exigir que una variable esté declarada ni que los tipos encajen.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bnf',
      vinculo: 'se-distingue-de',
      explicacion:
        'BNF es una manera de escribir gramáticas. La misma gramática se puede escribir en otras notaciones.',
    },
    {
      termino: 'ambiguedad',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una gramática puede describir bien qué frases son correctas y dar más de un árbol a algunas.',
    },
  ],
  citas: [
    { recurso: '06-2012-stanford-cs143-08-formal-grammars', lugar: 'pág. 2 a 5' },
    { recurso: '06-2023-jls-se21-chapter-2-grammars', lugar: '§2.1' },
  ],
});
