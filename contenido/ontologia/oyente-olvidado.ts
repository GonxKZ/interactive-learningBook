import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'oyente-olvidado',
  nombre: 'oyente olvidado',
  ingles: 'lapsed listener',
  variantes: ['oyentes olvidados', 'lapsed listener problem', 'observador olvidado'],
  necesidad:
    'Un recolector de basura libera lo que ya no usa nadie, y no puede saber que una lista de observadores se ha quedado con uno que ya no hace falta.',
  definicion:
    'Objeto que ha dejado de usarse y sigue en la lista de alguien a quien observaba. Ocupa memoria, recibe los avisos y trabaja para nada.',
  frontera:
    'La memoria sigue siendo suya y todo lo que hace está permitido, así que ningún detector lo señala. Se nota porque el programa crece y va más despacio cuanto más se usa.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'observer',
      vinculo: 'presupone',
      explicacion: 'Aparece cuando apuntarse es fácil y borrarse depende de que alguien se acuerde.',
    },
    {
      termino: 'fuga-de-memoria',
      vinculo: 'es-un',
      explicacion: 'Es memoria que no se va a volver a usar y que nadie libera.',
    },
    {
      termino: 'puntero-colgante',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con memoria manual pasa lo contrario. El observador sí se destruye, y lo que queda en la lista es una dirección que ya no vale.',
    },
  ],
  citas: [{ recurso: '15_lib_2014_nystrom_gpp_observer', lugar: '«Don’t worry, I’ve got a GC»' }],
});
