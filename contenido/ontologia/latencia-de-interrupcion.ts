import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'latencia-de-interrupcion',
  nombre: 'latencia de interrupción',
  ingles: 'interrupt latency',
  variantes: ['interrupt latency', 'interface latency'],
  necesidad:
    'Un puerto serie sin búfer guarda una letra. Si el manejador llega después de que haya entrado la siguiente, una de las dos se ha perdido. Lo que hay que saber es cuánto puede tardar en llegar.',
  definicion:
    'Tiempo que pasa desde que un periférico pide una [[interrupcion|interrupción]] hasta que se ejecuta la primera instrucción de su manejador.',
  frontera:
    'No es un número fijo del procesador. A lo que tarda el hardware en guardar el estado se le suma lo que haya que esperar porque las interrupciones están cerradas o porque corre algo más urgente. Para un plazo cuenta el peor caso. Hay quien mide hasta que el programa lee el dato, y sale más.',
  falsosAmigos: [
    {
      palabra: 'latencia',
      idioma: 'es',
      aclaracion:
        'La latencia de una instrucción o de la memoria se mide en unos pocos ciclos y depende del circuito. Esta depende también de cómo esté escrito el resto del programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'seccion-critica',
      vinculo: 'se-distingue-de',
      explicacion:
        'Mientras el programa está en una con las interrupciones cerradas, la espera de todas las demás crece.',
    },
    {
      termino: 'prioridad-de-interrupcion',
      vinculo: 'presupone',
      explicacion: 'A las menos urgentes les toca esperar a las otras.',
    },
  ],
  citas: [
    { recurso: 'valvano-2014-ebook-c12-interrupts', lugar: '§12.1, «Performance measures»' },
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.3.7, p. 2-25 a 2-27' },
  ],
});
