import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-de-sintaxis-abstracta',
  nombre: 'árbol de sintaxis abstracta',
  ingles: 'abstract syntax tree',
  variantes: ['árboles de sintaxis abstracta', 'árbol abstracto', 'árboles abstractos', 'AST'],
  necesidad:
    'El árbol que sale de la gramática tiene un nodo por cada regla, y muchas solo están para que no haya dos lecturas. A quien calcula o traduce le estorban.',
  definicion:
    'Un árbol con un nodo por cada cosa que dice el programa, sea una operación, una llamada o un `si`, y debajo de cada nodo lo que le hace falta. Los paréntesis y los signos de puntuación no salen, porque lo que decían ya está en la forma del árbol.',
  frontera:
    'Cada [[compilador]] decide qué quita. Clang guarda un nodo para los paréntesis, y Python no. Lo que suelen guardar todos es en qué línea y en qué columna estaba cada cosa, para los mensajes.',
  falsosAmigos: [
    {
      palabra: 'árbol de derivación',
      idioma: 'es',
      aclaracion:
        'Ese tiene un nodo por cada regla de la gramática que se ha usado, también las que solo sirven para pasar a otra. También se llama árbol concreto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'gramatica',
      vinculo: 'se-distingue-de',
      explicacion:
        'La gramática describe el texto. Dos lenguajes con gramáticas distintas pueden dar el mismo árbol para la misma cuenta.',
    },
  ],
  citas: [
    {
      recurso: '06-2021-nystrom-crafting-interpreters-05-representing-code',
      lugar: '§5.2',
    },
    { recurso: '06-2026-llvm-kaleidoscope-02-parser-ast', lugar: '§2.2' },
  ],
});
