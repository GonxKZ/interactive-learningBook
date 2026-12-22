import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'retiro',
  nombre: 'retiro',
  ingles: 'retirement',
  variantes: ['retirar', 'retirarse', 'retirement', 'commit'],
  necesidad:
    'Cuando las instrucciones se ejecutan antes de saber si harán falta, tiene que haber un momento en el que dejen de poder deshacerse.',
  definicion:
    'Momento en el que una instrucción que ha terminado bien pasa a ser definitiva, porque también lo son todas las que van delante de ella en el programa.',
  frontera:
    'Terminar no es retirarse. Una instrucción puede tener su resultado, y otras pueden estar usándolo, mucho antes de que le llegue el turno. Las que se descartan por ir detrás de un salto mal predicho no se retiran nunca, aunque hubieran terminado.',
  falsosAmigos: [
    {
      palabra: 'commit',
      idioma: 'en',
      aclaracion:
        'Es la misma palabra que usan las bases de datos y git para dar algo por definitivo. Aquí la decisión la toma el núcleo, instrucción a instrucción, y el programa no interviene.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bufer-de-reordenacion',
      vinculo: 'presupone',
      explicacion: 'Ahí está el orden en el que hay que retirarlas.',
    },
    {
      termino: 'ejecucion-fuera-de-orden',
      vinculo: 'parte-de',
      explicacion: 'Es el final del recorrido, donde vuelve a mandar el orden del programa.',
    },
  ],
  citas: [{ recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.10.3, pág. 34' }],
});
