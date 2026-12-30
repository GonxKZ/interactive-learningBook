import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ambito-lexico',
  nombre: 'ámbito léxico',
  ingles: 'lexical scope',
  variantes: [
    'ámbitos léxicos',
    'ámbito estático',
    'lexical scope',
    'lexical scoping',
    'static scope',
    'statically scoped',
  ],
  necesidad:
    'Quien escribe una función tiene que poder saber de qué variable habla cada nombre sin enterarse de quién la va a llamar ni de cómo ha llamado a las suyas.',
  definicion:
    'Regla por la que una [[variable-libre]] se refiere a la variable con ese nombre declarada más cerca en el texto que rodea a la función.',
  frontera:
    'El texto dice de qué variable se trata, y no cuánto vale. Si la variable cambia, la función ve el cambio. Y la variable tiene que durar lo que dure la función, aunque ya haya acabado quien la creó.',
  falsosAmigos: [
    {
      palabra: 'analizador léxico',
      idioma: 'es',
      aclaracion:
        'Es la parte de un compilador que separa el texto en palabras. Lo único que comparten es que las dos miran el texto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ambito-dinamico',
      vinculo: 'alternativa-a',
      explicacion: 'Busca entre las variables creadas al ejecutar, de la última a la primera.',
    },
    { termino: 'ambito', vinculo: 'es-un', explicacion: 'Es la regla de casi todos los lenguajes de hoy.' },
    {
      termino: 'clausura',
      vinculo: 'se-implementa-con',
      explicacion: 'La función lleva consigo las variables del sitio donde se escribió.',
    },
  ],
  citas: [
    { recurso: '05-2013-shinn-cowan-gleckler-r7rs-scheme-report', lugar: '§1.1, p. 5, y §3.1, p. 9' },
    { recurso: '05-1979-mccarthy-hopl1-history-of-lisp', lugar: '«Free variables», p. 11' },
  ],
});
