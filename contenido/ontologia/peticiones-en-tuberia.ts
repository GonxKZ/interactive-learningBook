import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'peticiones-en-tuberia',
  nombre: 'peticiones en tubería',
  ingles: 'HTTP pipelining',
  variantes: ['petición en tubería', 'pipelining', 'HTTP pipelining'],
  necesidad:
    'Con una conexión abierta, el cliente todavía pasa una ida y vuelta sin hacer nada por cada petición, esperando para pedir la siguiente.',
  definicion:
    'Varias peticiones de HTTP/1.1 enviadas seguidas por una conexión, sin esperar las respuestas, que tienen que volver en el mismo orden.',
  frontera:
    'El servidor puede preparar las respuestas a la vez, pero no mandarlas según las termina. Los navegadores no la usan.',
  falsosAmigos: [
    {
      palabra: 'pipeline',
      idioma: 'en',
      aclaracion:
        'También es la segmentación de un procesador, que solapa las etapas de varias instrucciones. La idea se parece y no tienen más relación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bloqueo-en-cabeza-de-linea',
      vinculo: 'presupone',
      explicacion: 'Es el problema que la hizo fracasar. Una respuesta lenta para a las que van detrás.',
    },
    {
      termino: 'flujo-http2',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con flujos cada trozo dice de quién es, y las respuestas pueden volver en cualquier orden.',
    },
  ],
  citas: [
    { recurso: 'fielding-2022-rfc9112-http11', lugar: '§9.3.2' },
    { recurso: '16_lib_2013_grigorik_hpbn_11_http1x', lugar: '«HTTP Pipelining»' },
  ],
});
