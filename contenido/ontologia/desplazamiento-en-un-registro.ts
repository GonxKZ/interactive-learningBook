import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desplazamiento-en-un-registro',
  nombre: 'desplazamiento en un registro',
  ingles: 'offset',
  variantes: ['desplazamiento de un mensaje', 'sitio en el registro', 'offsets', 'log offset'],
  necesidad:
    'Con un identificador cualquiera hace falta un índice que diga dónde está cada mensaje. Y quien lee necesita apuntar por dónde va con un solo número.',
  definicion:
    'Número que dice en qué punto de un registro empieza un mensaje. Sirve a la vez para nombrarlo, para encontrarlo y para recordar hasta dónde se ha leído.',
  frontera:
    'Solo vale dentro de una partición. No dice nada sobre el orden entre dos mensajes de particiones distintas. En Kafka eran bytes en 2011, y ahora cuenta mensajes.',
  falsosAmigos: [
    {
      palabra: 'desplazamiento',
      idioma: 'es',
      aclaracion:
        'En una dirección de memoria es la distancia desde una base. Aquí la base es el principio del registro, aunque ese trozo ya se haya borrado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'entrega-al-menos-una-vez',
      vinculo: 'se-distingue-de',
      explicacion: 'Que un mensaje llegue dos veces depende de cuándo se apunte el desplazamiento.',
    },
  ],
  citas: [
    { recurso: '16_pap_2011_kreps_narkhede_rao_kafka_distributed_log', lugar: '§ 3.1, p. 3' },
    { recurso: 'apache-2025-kafka-message-format', lugar: '«Record Batch»' },
  ],
});
