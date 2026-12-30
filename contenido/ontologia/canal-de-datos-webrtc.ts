import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'canal-de-datos-webrtc',
  nombre: 'canal de datos de WebRTC',
  ingles: 'WebRTC data channel',
  variantes: ['canal de datos', 'canales de datos', 'data channel', 'RTCDataChannel'],
  necesidad:
    'En un juego o una llamada, un dato viejo que llega tarde no sirve, y TCP hace esperar a los nuevos hasta que lo repite.',
  definicion:
    'Camino para mandar mensajes de un navegador a otro directamente, en el que se elige si llegan en orden y cuántas veces se repite lo que se pierde.',
  frontera:
    'Necesita que alguien lleve antes unas notas de un navegador al otro. Sin repeticiones, un mensaje que no cabe en un paquete se pierde entero si falta un trozo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'datagrama',
      vinculo: 'presupone',
      explicacion: 'Viaja en datagramas de UDP, cifrados.',
    },
    {
      termino: 'trama-websocket',
      vinculo: 'se-distingue-de',
      explicacion: 'Un WebSocket va por TCP a un servidor, siempre en orden y sin perder nada.',
    },
  ],
  citas: [
    { recurso: 'jesup-2021-rfc8832-dcep', lugar: '§5.1 y §6' },
    {
      recurso: '16_lib_2013_grigorik_hpbn_18_webrtc',
      lugar: '«DataChannel» y «Configuring Message Order and Reliability»',
    },
  ],
});
