import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-un-golpe-en-la-cola',
  titulo: 'Un golpe que se pide y suena después',
  unidadDeTiempo: null,
  participantes: [
    { id: 'iman', nombre: 'El imán', queEs: 'Choca contra un contenedor y quiere que se oiga.' },
    { id: 'cola', nombre: 'La cola', queEs: 'Un array con las peticiones que nadie ha atendido.' },
    { id: 'audio', nombre: 'El audio', queEs: 'La mira una vez por fotograma.' },
    { id: 'tarjeta', nombre: 'La tarjeta de sonido', queEs: 'Mezcla hasta dieciséis sonidos a la vez.' },
  ],
  intercambios: [
    {
      id: 'pone',
      de: 'iman',
      a: 'cola',
      sale: 1,
      llega: 2,
      texto: 'pon(golpe, 80)',
      explicacion: 'Se copian dos números. El imán no sabe si sonará.',
    },
    {
      id: 'repite',
      de: 'iman',
      a: 'cola',
      sale: 3,
      llega: 4,
      texto: 'pon(golpe, 100)',
      explicacion: 'El contenedor rebota en otro. Ya hay un golpe esperando, y se queda el volumen mayor.',
    },
    {
      id: 'mira',
      de: 'audio',
      a: 'cola',
      sale: 7,
      llega: 8,
      texto: 'actualiza()',
      explicacion: 'Le toca al audio, y se lleva todo lo que hay.',
    },
    {
      id: 'da',
      de: 'cola',
      a: 'audio',
      sale: 8,
      llega: 9,
      texto: 'un golpe, 100',
      explicacion: 'De dos peticiones ha quedado una. La cola se queda vacía.',
    },
    {
      id: 'suena',
      de: 'audio',
      a: 'tarjeta',
      sale: 12,
      llega: 13,
      texto: 'mezcla el golpe',
      explicacion: 'Empieza a sonar cuando el imán lleva un rato con otra cosa.',
    },
  ],
  actividades: [
    {
      id: 'sigue',
      de: 'iman',
      desde: 4,
      hasta: 13,
      texto: 'Sigue la pelea',
      explicacion: 'No espera a nadie, ni aunque el sonido haya que leerlo del disco.',
      espera: false,
    },
    {
      id: 'lee',
      de: 'audio',
      desde: 9,
      hasta: 12,
      texto: 'Lee el golpe del disco',
      explicacion: 'Tarda lo que tarde. Si lo hiciera quien lo pide, el juego estaría parado todo este rato.',
      espera: true,
    },
  ],
  citas: [{ recurso: '15_lib_2014_nystrom_gpp_event_queue', lugar: '«The Pattern»' }],
};

export default secuencia;
