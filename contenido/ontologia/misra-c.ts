import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'misra-c',
  nombre: 'MISRA C',
  ingles: 'MISRA C',
  variantes: ['MISRA', 'reglas MISRA', 'MISRA C guidelines'],
  necesidad:
    'C deja escribir cosas que cada compilador entiende a su manera, o que no significan nada. En el programa que frena un coche, alguien tiene que haber decidido cuáles no se usan.',
  definicion:
    'Lista de reglas sobre qué partes de C se pueden usar, y cómo, en programas de los que depende la seguridad de alguien. La publica una asociación de la industria del automóvil, y muchas de las reglas las puede comprobar una herramienta sin ejecutar el programa.',
  frontera:
    'No es una norma de ISO ni forma parte de C, y el compilador no la conoce. Un programa puede cumplirla entera y hacer lo que no debe. El texto de las reglas no está entre las fuentes de este libro, así que aquí se cuenta solo lo que otros dicen de ellas.',
  falsosAmigos: [
    {
      palabra: 'estilo',
      idioma: 'es',
      aclaracion:
        'Una guía de estilo se ocupa de que el código se lea igual en todas partes. Estas reglas se ocupan de que signifique lo mismo en todas partes.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'comportamiento-indefinido',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una de las cosas que las reglas intentan mantener lejos.',
    },
  ],
  citas: [
    { recurso: 'samek-2009-uml-statecharts-cpp-2ed', lugar: '§4.1, p. 166 del PDF' },
    { recurso: 'samek-2009-uml-statecharts-cpp-2ed', lugar: '§7.1.1, p. 322 del PDF' },
  ],
});
