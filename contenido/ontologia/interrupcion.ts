import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'interrupcion',
  nombre: 'interrupción',
  ingles: 'interrupt',
  variantes: ['interrupciones', 'IRQ', 'interrupt request'],
  necesidad:
    'Un procesador que espera una letra preguntando por ella no puede hacer otra cosa, y uno que se pone a otra cosa puede llegar tarde a la letra. Hace falta que sea el circuito quien avise.',
  definicion:
    'Aviso de un circuito que hace que el procesador deje el programa entre dos instrucciones, ejecute un [[manejador-de-interrupcion|manejador]] y vuelva a donde estaba.',
  frontera:
    'El programa no la llama ni sabe cuándo va a llegar. Tampoco entra siempre al momento, porque puede encontrarse las interrupciones cerradas o algo más urgente en marcha. Entonces se queda apuntada.',
  falsosAmigos: [
    {
      palabra: 'interrupción por software',
      idioma: 'es',
      aclaracion:
        'En x86 es la instrucción `int`, que salta a un manejador porque el programa lo pide. Usa la misma tabla y no tiene nada de inesperado.',
    },
    {
      palabra: 'interrupt',
      idioma: 'en',
      aclaracion:
        'En Java, `Thread.interrupt()` levanta una marca en otro hilo para pedirle que termine. No tiene que ver con el hardware y el hilo puede no hacerle caso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sondeo',
      vinculo: 'alternativa-a',
      explicacion: 'Con el sondeo pregunta el programa. Aquí avisa el periférico.',
    },
    {
      termino: 'excepcion-del-procesador',
      vinculo: 'se-distingue-de',
      explicacion:
        'La excepción la causa la instrucción que se está ejecutando. La interrupción viene de fuera y le da igual cuál sea. Arm llama excepciones a las dos.',
    },
    {
      termino: 'periferico',
      vinculo: 'presupone',
      explicacion: 'Alguien trabaja por su cuenta mientras el programa hace otra cosa, y al acabar avisa.',
    },
  ],
  citas: [
    { recurso: 'valvano-2014-ebook-c12-interrupts', lugar: '§12.1' },
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.3, p. 2-21 a 2-28' },
  ],
});
