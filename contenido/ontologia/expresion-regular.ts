import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expresion-regular',
  nombre: 'expresión regular',
  ingles: 'regular expression',
  variantes: ['expresiones regulares', 'regular expression', 'regular expressions', 'regex'],
  necesidad:
    'Los nombres que admite un lenguaje son infinitos y no se pueden dar en una lista. Hace falta una descripción corta de todos.',
  definicion:
    'Una fórmula que describe un conjunto de textos con letras sueltas y tres operaciones, que son poner una cosa detrás de otra, elegir entre dos y repetir cero o más veces.',
  frontera:
    'No puede exigir que haya tantas cosas de una clase como de otra, así que no sirve para los paréntesis bien cerrados. Muchas bibliotecas la llaman igual y añaden referencias hacia atrás, como `\\1`, con las que sí se puede.',
  falsosAmigos: [
    {
      palabra: 'expresión',
      idioma: 'es',
      aclaracion:
        'Una expresión de un programa se calcula y da un valor. Una expresión regular describe textos y no vale nada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'automata-finito',
      vinculo: 'se-implementa-con',
      explicacion:
        'De cualquier expresión regular se puede sacar un autómata finito que acepta los mismos textos, y también al revés.',
    },
    {
      termino: 'gramatica',
      vinculo: 'se-distingue-de',
      explicacion: 'Una gramática pone nombre a lo que describe y puede volver a usarlo dentro de sí mismo.',
    },
  ],
  citas: [
    { recurso: '06-2014-cmu-15411-pfenning-07-lexical-analysis', lugar: '§2, pág. L7.2' },
    { recurso: '05-1968-thompson-regular-expression-search-algorithm', lugar: 'pág. 419' },
  ],
});
