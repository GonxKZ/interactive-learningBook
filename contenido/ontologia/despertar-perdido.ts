import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'despertar-perdido',
  nombre: 'despertar perdido',
  ingles: 'lost wakeup',
  variantes: ['despertares perdidos', 'lost wakeup', 'aviso perdido'],
  necesidad:
    'El programa se para de vez en cuando. El dato está listo, nadie más va a avisar, y el hilo que lo esperaba sigue dormido.',
  definicion:
    'Error en el que un aviso llega cuando el [[hilo|hilo]] que lo esperaba ya ha mirado y todavía no se ha dormido. El aviso no lo recibe nadie, y ese hilo se duerme después.',
  frontera:
    'Hace falta que se pueda colar algo entre mirar y dormirse. Si quien cambia el dato lo hace con el mismo [[mutex|mutex]] cogido, no puede pasar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'variable-de-condicion',
      vinculo: 'presupone',
      explicacion: 'Como no guarda los avisos, se pueden perder.',
    },
    {
      termino: 'futex',
      vinculo: 'se-distingue-de',
      explicacion: 'El núcleo lo evita de otra manera, comparando un valor antes de dormir al hilo.',
    },
  ],
  citas: [{ recurso: '03-libro-2023-ostep-30-threads-cv', lugar: 'p. 5' }],
});
