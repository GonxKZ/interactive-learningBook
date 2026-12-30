import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bnf',
  nombre: 'BNF',
  ingles: 'Backus-Naur form',
  variantes: ['EBNF', 'Backus-Naur form', 'notación de Backus y Naur', 'forma de Backus-Naur'],
  necesidad:
    'Contar la sintaxis de un lenguaje con palabras y ejemplos deja dudas, y dos compiladores acaban aceptando cosas distintas.',
  definicion:
    'Una notación para escribir [[gramatica|gramáticas]] libres de contexto, la del informe de ALGOL 60. Los nombres van entre ángulos, `::=` separa los dos lados y `|` separa las formas posibles.',
  frontera:
    'No tiene signos para lo opcional ni para lo que se repite, y hay que decirlo con una regla que se nombra a sí misma. Las variantes que los añaden se llaman EBNF, y hay muchas. La norma ISO 14977 describe una.',
  falsosAmigos: [
    {
      palabra: 'BNF',
      idioma: 'en',
      aclaracion:
        'La N es de Peter Naur, que preparó el informe de ALGOL 60. Una forma normal de una gramática es otra cosa, una manera de reescribir sus reglas para que todas tengan la misma pinta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'gramatica',
      vinculo: 'presupone',
      explicacion: 'Lo que se escribe en BNF es una gramática libre de contexto.',
    },
  ],
  citas: [
    { recurso: '05-1960-naur-backus-report-algol60', lugar: '§1.1, pág. 301' },
    { recurso: '06-1996-iso-14977-ebnf-final-draft', lugar: 'pág. iv y vi' },
    { recurso: '06-2012-stanford-cs143-08-formal-grammars', lugar: 'pág. 2' },
  ],
});
