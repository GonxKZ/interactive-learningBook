import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analizador-sintactico',
  nombre: 'analizador sintáctico',
  ingles: 'parser',
  variantes: ['analizadores sintácticos', 'parser', 'parsers', 'análisis sintáctico'],
  necesidad:
    'En una fila de fichas no se ve que `b * c` es el lado derecho de una suma. Para calcularla o traducirla hay que averiguar antes qué contiene a qué.',
  definicion:
    'La parte de un [[compilador]] que lee las [[token|fichas]] de un programa y construye un árbol con ellas, siguiendo una [[gramatica|gramática]]. Si no se puede, dice en qué sitio y qué esperaba.',
  frontera:
    'No comprueba que las variables existan ni que los tipos encajen. Un programa puede tener su árbol y no tener ningún sentido, y de eso se ocupa la etapa siguiente.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'analizador-lexico',
      vinculo: 'presupone',
      explicacion:
        'Casi todos leen las fichas que ha sacado otro. Los que siguen una PEG pueden leer directamente las letras.',
    },
    {
      termino: 'arbol-de-sintaxis-abstracta',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que entrega cuando el programa está bien escrito.',
    },
  ],
  citas: [
    { recurso: '06-2012-stanford-cs143-09-top-down-parsing', lugar: 'pág. 1 a 3' },
    { recurso: '06-2021-nystrom-crafting-interpreters-06-parsing-expressions', lugar: '§6.1 y §6.3' },
  ],
});
