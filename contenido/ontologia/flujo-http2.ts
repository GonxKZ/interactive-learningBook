import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'flujo-http2',
  nombre: 'flujo de HTTP/2',
  ingles: 'HTTP/2 stream',
  variantes: ['flujo', 'flujos', 'stream'],
  necesidad:
    'Si por una conexión van varias peticiones a la vez, el otro lado tiene que saber qué trozos van juntos.',
  definicion:
    'Conversación independiente dentro de una conexión de HTTP/2, normalmente una petición con su respuesta. Se reconoce por un número que llevan todas sus tramas.',
  frontera:
    'Es independiente para HTTP y no para TCP. Si se pierde un paquete de la conexión se paran todos los flujos, aunque el paquete solo llevara datos de uno.',
  falsosAmigos: [
    {
      palabra: 'stream',
      idioma: 'en',
      aclaracion:
        'TCP llama *stream* a toda la secuencia de bytes de una conexión, y *streaming* es ir usando algo mientras llega.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'conexion-persistente',
      vinculo: 'presupone',
      explicacion: 'Los flujos se van abriendo y cerrando dentro de una conexión que sigue abierta.',
    },
    {
      termino: 'bloqueo-en-cabeza-de-linea',
      vinculo: 'se-distingue-de',
      explicacion: 'Quitan el que había entre respuestas de HTTP. El de TCP sigue debajo.',
    },
  ],
  citas: [
    { recurso: 'thomson-2022-rfc9113-http2', lugar: '§5' },
    { recurso: '16_lib_2013_grigorik_hpbn_12_http2', lugar: '«Streams, Messages, and Frames»' },
  ],
});
