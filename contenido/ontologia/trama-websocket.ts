import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'trama-websocket',
  nombre: 'trama de WebSocket',
  ingles: 'WebSocket frame',
  variantes: ['WebSocket frame'],
  necesidad:
    'Por TCP llegan bytes seguidos. Para mandar mensajes hay que decir dónde acaba cada uno, y gastar en eso lo menos posible.',
  definicion:
    'Trozo de un mensaje de WebSocket, o el mensaje entero. Lleva delante de 2 a 14 bytes con su tipo, si es el último, su longitud y, si sale del cliente, una máscara.',
  frontera:
    'No lleva ningún número que diga a qué mensaje pertenece, así que los trozos de dos mensajes no se pueden mezclar. La máscara no cifra, porque va escrita al lado.',
  falsosAmigos: [
    {
      palabra: 'mask',
      idioma: 'en',
      aclaracion:
        'Aquí es una llave de cuatro bytes con la que se hace XOR. No elige bits, como la máscara de bits de otros capítulos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'trama-http2',
      vinculo: 'se-distingue-de',
      explicacion: 'La de HTTP/2 tiene siempre nueve bytes de cabecera y dice de qué flujo es.',
    },
    {
      termino: 'bloqueo-en-cabeza-de-linea',
      vinculo: 'presupone',
      explicacion: 'Un mensaje largo para a los siguientes aunque vaya partido en tramas.',
    },
  ],
  citas: [
    { recurso: 'fette-2011-rfc6455-websocket', lugar: '§5.2' },
    { recurso: '16_lib_2013_grigorik_hpbn_17_websocket', lugar: '«Binary Framing Layer»' },
  ],
});
