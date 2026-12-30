import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bandeja-de-salida',
  nombre: 'bandeja de salida',
  ingles: 'transactional outbox',
  variantes: ['outbox', 'tabla de salida'],
  necesidad:
    'La reserva se ha guardado y el programa se apaga antes de mandar el aviso. Nadie sabrá que falta.',
  definicion:
    'Tabla de la propia base de datos en la que se apunta el mensaje en la misma transacción que el cambio. Otro proceso lee la tabla y lo manda.',
  frontera:
    'Asegura que el mensaje sale al menos una vez. Puede salir dos, y quien lo recibe tiene que darse cuenta.',
  falsosAmigos: [
    {
      palabra: 'bandeja de salida',
      idioma: 'es',
      aclaracion:
        'En un programa de correo es donde esperan los mensajes sin enviar. La idea es la misma, y aquí quien escribe en ella es el programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'entrega-al-menos-una-vez',
      vinculo: 'presupone',
      explicacion:
        'El que reparte tacha el mensaje después de mandarlo, y se puede apagar entre las dos cosas.',
    },
    {
      termino: 'transaccion',
      vinculo: 'presupone',
      explicacion: 'El cambio y el mensaje se guardan los dos o ninguno.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2026_microsoft_cloud_pattern_cqrs',
      lugar: '«Separate models in different data stores»',
    },
    { recurso: '16_pap_2007_helland_life_beyond_distributed_transactions_cidr', lugar: '§3, p. 6' },
  ],
});
