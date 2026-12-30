import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'latencia-de-propagacion',
  nombre: 'latencia de propagación',
  ingles: 'propagation delay',
  variantes: ['retardo de propagación', 'propagation delay'],
  necesidad:
    'Al contratar una línea mejor hay una parte de la espera que no baja nada. Hacía falta separarla de las que sí.',
  definicion:
    'Tiempo que tarda una señal en recorrer el camino entre dos puntos. Es la distancia dividida entre la velocidad de la señal, que en una fibra ronda los 200 000 kilómetros por segundo.',
  frontera:
    'La distancia que cuenta es la del cable, que casi nunca va en línea recta. Entre dos ciudades suele ser bastante mayor que la del mapa.',
  falsosAmigos: [
    {
      palabra: 'delay',
      idioma: 'en',
      aclaracion:
        'A secas puede ser cualquiera de los cuatro tiempos que se pierden en un tramo. El de poner los bits en el cable es *transmission delay*.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'parte-de',
      explicacion: 'Se le suman la transmisión, el procesamiento y la espera en las colas.',
    },
    {
      termino: 'ancho-de-banda',
      vinculo: 'se-distingue-de',
      explicacion:
        'El ancho de banda dice cuántos bits entran por segundo en el cable. Lo que tarda cada uno en cruzarlo no depende de eso.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2013_grigorik_hpbn_01_latency_and_bandwidth',
      lugar: '«The Many Components of Latency»',
    },
    {
      recurso: '16_lib_2013_grigorik_hpbn_01_latency_and_bandwidth',
      lugar: '«Speed of Light and Propagation Latency»',
    },
  ],
});
