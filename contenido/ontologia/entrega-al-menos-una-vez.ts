import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'entrega-al-menos-una-vez',
  nombre: 'entrega al menos una vez',
  ingles: 'at-least-once delivery',
  variantes: ['al menos una vez', 'at least once', 'at-least-once'],
  necesidad:
    'Quien procesa un mensaje se puede caer justo después de hacerlo y antes de decirlo. Al volver, alguien tiene que decidir si se repite.',
  definicion:
    'Promesa de que ningún mensaje se queda sin tratar, a cambio de que alguno se trate dos veces. Se consigue apuntando que está hecho después de hacerlo.',
  frontera:
    'La promesa es sobre quién lo recibe, y no sobre lo que pasa después. Para que repetir no haga daño, la operación tiene que poder hacerse dos veces con el mismo resultado, o hay que guardar qué se ha hecho ya.',
  falsosAmigos: [
    {
      palabra: 'exactamente una vez',
      idioma: 'es',
      aclaracion:
        'Suele querer decir que el efecto se nota una vez, aunque el mensaje haya llegado dos. Hay que leer la letra pequeña de cada sistema.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transaccion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Si el efecto y la nota de que está hecho se guardan en la misma transacción, repetir ya no cambia nada.',
    },
  ],
  citas: [
    { recurso: '16_pap_2011_kreps_narkhede_rao_kafka_distributed_log', lugar: '§ 3.3, p. 4' },
    { recurso: 'apache-2025-kafka-design', lugar: '«Message Delivery Semantics»' },
  ],
});
