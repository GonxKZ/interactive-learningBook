import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tiempo-de-ida-y-vuelta',
  nombre: 'tiempo de ida y vuelta',
  ingles: 'round-trip time',
  variantes: ['ida y vuelta', 'idas y vueltas', 'RTT', 'round-trip time'],
  necesidad:
    'Quien pregunta algo por una red no nota la ida. Nota lo que pasa hasta que tiene la respuesta, y en los protocolos se cuentan esas esperas enteras.',
  definicion:
    'Lo que pasa desde que sale un paquete hasta que llega la contestación a quien lo mandó. Incluye los dos caminos y lo que tarde el otro lado en contestar.',
  frontera:
    'La ida y la vuelta pueden ir por caminos distintos y durar distinto. Partir el tiempo por la mitad para saber cuánto dura la ida es una suposición.',
  falsosAmigos: [
    {
      palabra: 'latency',
      idioma: 'en',
      aclaracion:
        'Hay quien da la ida sola y quien da la ida y vuelta con esa misma palabra. Conviene preguntar cuál de las dos es.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Linux dice el que ha medido en una conexión con `TCP_INFO`, en microsegundos.',
      codigo: 'getsockopt(s, IPPROTO_TCP, TCP_INFO, &t, &n);  // t.tcpi_rtt',
    },
    cpp: { como: 'Igual que en C, con la misma llamada.' },
    java: {
      noExiste:
        'La biblioteca estándar no da el de una conexión. Se mide desde el programa, con dos lecturas del reloj.',
    },
    python: {
      como: '`getsockopt` con `socket.TCP_INFO` devuelve los bytes de la estructura, y hay que separarlos a mano.',
    },
    rust: { como: 'Con la crate `libc`, igual que en C. En la biblioteca estándar no está.' },
    cuda: { noExiste: 'CUDA no tiene llamadas de red.' },
  },
  vecinos: [
    {
      termino: 'latencia-de-propagacion',
      vinculo: 'presupone',
      explicacion: 'En una distancia larga, casi todo es el doble de la propagación.',
    },
  ],
  citas: [
    { recurso: '16_lib_2013_grigorik_hpbn_01_latency_and_bandwidth', lugar: 'tabla 1-1' },
    { recurso: '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp', lugar: '«Three-Way Handshake»' },
  ],
});
