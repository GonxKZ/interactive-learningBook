import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'perro-guardian',
  nombre: 'perro guardián',
  ingles: 'watchdog timer',
  variantes: ['watchdog', 'watchdog timer', 'temporizador guardián'],
  necesidad:
    'Un aparato que se queda atascado a las tres de la mañana no tiene a nadie que lo apague y lo encienda. Algo que no dependa del programa tiene que darse cuenta y reiniciarlo.',
  definicion:
    'Contador del hardware que baja solo y reinicia el chip si llega a cero. El programa tiene que recargarlo cada cierto tiempo, y al hacerlo afirma que sigue funcionando.',
  frontera:
    'No sabe si el programa va bien. Solo sabe si alguien lo ha recargado. Si quien lo recarga es una interrupción, seguirá haciéndolo con todo lo demás parado. Tampoco arregla nada, porque después de reiniciar el fallo sigue ahí.',
  falsosAmigos: [
    {
      palabra: 'timeout',
      idioma: 'en',
      aclaracion:
        'Un *timeout* lo mira el propio programa, y si el programa está atascado no lo mira nadie. El perro guardián cuenta aparte.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'plazo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Incumplir un plazo es llegar tarde a un trabajo. El perro guardián se da cuenta de algo más burdo, que hace demasiado que nadie da señales de vida.',
    },
    {
      termino: 'volatile',
      vinculo: 'presupone',
      explicacion:
        'Recargarlo es tocar un registro, y el compilador quitaría ese acceso si no supiera que importa.',
    },
  ],
  citas: [
    { recurso: 'eide-regehr-2008-volatiles-miscompiled', lugar: '§1, p. 1 y 2' },
    { recurso: 'samek-2009-uml-statecharts-cpp-2ed', lugar: '§6.6.1, p. 305 del PDF' },
  ],
});
