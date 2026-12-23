import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'evaluador-metacircular',
  nombre: 'evaluador metacircular',
  ingles: 'metacircular evaluator',
  variantes: ['evaluadores metacirculares', 'metacircular'],
  necesidad:
    'McCarthy quería demostrar que con Lisp bastaba para describir cualquier cálculo, incluido el de ejecutar programas de Lisp. Para eso tenía que escribir el evaluador en el propio Lisp.',
  definicion: 'Evaluador escrito en el mismo lenguaje que evalúa.',
  frontera:
    'Explica bien lo que hace con sus propias palabras, como cuándo se evalúa cada argumento, y no explica lo que toma del lenguaje en el que está escrito. Si suma con la suma de ese lenguaje, no dice qué pasa cuando no cabe. Un compilador escrito en el lenguaje que compila es otra cosa, porque traduce y no ejecuta.',
  falsosAmigos: [
    {
      palabra: 'autoalojamiento',
      idioma: 'es',
      aclaracion:
        'Se dice de un compilador que puede compilar su propio código. El resultado es un programa que ya no necesita a nadie. Un evaluador metacircular siempre necesita otro debajo que lo ejecute.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se puede escribir en C un intérprete de C, y un programa de C no tiene ninguno a mano.' },
    cpp: { noExiste: 'Como en C.' },
    java: {
      noExiste:
        'Un programa de Java puede cargar clases ya compiladas, y no hay en el lenguaje quien evalúe un texto.',
    },
    python: {
      como: 'Trae `eval` y `exec`, que ejecutan un texto con los nombres que se les den. Están hechos en C, así que no son metacirculares. Con el módulo `ast`, que da el árbol, se puede escribir uno que sí lo sea.',
      codigo: "eval('n + 1', {'n': 2})   # 3",
    },
    rust: { noExiste: 'Como en C.' },
    cuda: { noExiste: 'Como en C.' },
  },
  vecinos: [
    {
      termino: 'entorno',
      vinculo: 'presupone',
      explicacion:
        'El evaluador recibe siempre dos cosas, la expresión y el entorno en el que hay que buscar sus nombres.',
    },
  ],
  citas: [
    { recurso: '06-1996-abelson-sussman-sicp-2ed', lugar: '§4.1, pág. 492' },
    { recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions', lugar: '§3.f' },
  ],
});
