import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'trama-http2',
  nombre: 'trama de HTTP/2',
  ingles: 'HTTP/2 frame',
  variantes: ['trama', 'tramas', 'frame'],
  necesidad:
    'Para mezclar varias respuestas en una conexión hay que partirlas, y cada trozo tiene que decir cuánto mide y de cuál es.',
  definicion:
    'Trozo en que HTTP/2 reparte todo lo que envía. Lleva delante nueve bytes con su longitud, su tipo, unas banderas y el número de su flujo.',
  frontera:
    'No coincide con los paquetes de la red. Una trama puede ir en varios paquetes y en un paquete caben varias tramas.',
  falsosAmigos: [
    {
      palabra: 'frame',
      idioma: 'en',
      aclaracion:
        'En inglés es también el marco de una llamada en la pila, el fotograma de un vídeo y la trama de Ethernet, que es la que va por el cable.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'flujo-http2',
      vinculo: 'parte-de',
      explicacion:
        'Todas las tramas con cabeceras o datos pertenecen a un flujo. Las que hablan de la conexión llevan el 0.',
    },
    {
      termino: 'registro-tls',
      vinculo: 'se-distingue-de',
      explicacion: 'El registro es el sobre cifrado. Dentro puede haber media trama o diez.',
    },
    {
      termino: 'trama-websocket',
      vinculo: 'se-distingue-de',
      explicacion: 'La de WebSocket mide de 2 a 14 bytes de cabecera y no dice a qué conversación pertenece.',
    },
  ],
  citas: [
    { recurso: 'thomson-2022-rfc9113-http2', lugar: '§4.1 y §6' },
    { recurso: '16_lib_2013_grigorik_hpbn_12_http2', lugar: '«Brief Introduction to Binary Framing»' },
  ],
});
