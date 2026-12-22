import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ciclo-de-reloj',
  nombre: 'ciclo de reloj',
  ingles: 'clock cycle',
  variantes: ['ciclos de reloj', 'ciclo', 'clock cycle'],
  necesidad:
    'Para decir cuánto tarda una operación dentro de un procesador, los nanosegundos sirven mal, porque el mismo procesador va más deprisa o más despacio según el momento. Lo que no cambia es cuántas veces tiene que subir el reloj.',
  definicion:
    'Tiempo entre un flanco de subida del [[reloj]] y el siguiente. Es la unidad en la que se mide lo que tarda un procesador.',
  frontera:
    'Cuánto dura no es fijo. Un procesador actual cambia de frecuencia muchas veces por segundo, así que un número de ciclos solo se convierte en tiempo si se sabe a qué frecuencia iba. Y contar ciclos no es contar instrucciones, porque en un ciclo pueden acabar varias o ninguna.',
  falsosAmigos: [
    {
      palabra: 'ciclo de instrucción',
      idioma: 'es',
      aclaracion:
        'Es lo que hace un procesador para ejecutar una instrucción, desde que la busca hasta que guarda el resultado. Puede ocupar varios ciclos de reloj.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reloj',
      vinculo: 'presupone',
      explicacion: 'Es la distancia en el tiempo entre dos subidas seguidas de esa señal.',
    },
    {
      termino: 'camino-critico',
      vinculo: 'presupone',
      explicacion: 'No puede durar menos de lo que tarda el camino más lento entre dos registros.',
    },
  ],
  citas: [{ recurso: 'valvano-2014-ebook-c10-fsm', lugar: '§10.1' }],
});
