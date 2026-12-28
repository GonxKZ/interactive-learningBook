import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'implementacion-de-referencia',
  nombre: 'implementación de referencia',
  ingles: 'reference implementation',
  variantes: ['implementaciones de referencia', 'reference implementation'],
  necesidad:
    'El manual de un lenguaje no contesta a todo. Cuando alguien hace otro intérprete y se encuentra con un caso que no está escrito, tiene que saber en quién fijarse.',
  definicion:
    'El compilador o el intérprete al que se mira para saber qué tiene que hacer un programa del lenguaje. En Python es CPython.',
  frontera:
    'No todo lo que hace es parte del lenguaje. El manual de Python lleva apartes para decir qué es cosa de CPython y puede ser distinto en otro intérprete. Un programa que depende de esas cosas funciona hasta que se cambia de intérprete.',
  falsosAmigos: [
    {
      palabra: 'referencia',
      idioma: 'es',
      aclaracion:
        'En programación una referencia es una manera de llegar a un valor. Aquí tiene el sentido corriente, el modelo con el que se comparan los demás.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'norma-publicada',
      vinculo: 'se-distingue-de',
      explicacion:
        'La norma es un texto y no se ejecuta. Si un compilador hace otra cosa, el que está mal es él.',
    },
  ],
  citas: [
    { recurso: '08-guide-2026-python-datamodel', lugar: '«Objects, values and types», notas sobre CPython' },
  ],
});
