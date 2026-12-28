import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'percentil',
  nombre: 'percentil',
  ingles: 'percentile',
  variantes: ['percentiles', 'p50', 'p90', 'p99', 'p99,9'],
  necesidad:
    'Una media de 3 ms puede venir de peticiones que tardan todas 3, o de casi todas 1 y unas pocas 200. Para saber cuál de las dos cosas pasa hay que mirar las medidas ordenadas.',
  definicion:
    'El percentil 99 de unas medidas, que se escribe p99, es la menor de ellas que deja a la izquierda, contándose a sí misma, al menos 99 de cada 100. El p50 es la mediana.',
  frontera:
    'El p99 no es lo peor que puede pasar, porque una de cada cien medidas tarda más que él y no dice cuánto. Tampoco se pueden promediar los p99 de varias máquinas para sacar el de todas.',
  falsosAmigos: [
    {
      palabra: 'percentil',
      idioma: 'es',
      aclaracion:
        'No es un tanto por ciento. El p99 de unas latencias se mide en milisegundos, como las latencias.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'presupone',
      explicacion:
        'Las latencias de un servicio se suelen contar con dos o tres percentiles, porque la media esconde las largas.',
    },
  ],
  citas: [
    { recurso: '16_pap_2013_dean_barroso_the_tail_at_scale_cacm', lugar: 'pp. 76 y 77' },
    { recurso: 'mit-6172-2018-lec10', lugar: 'diapositiva 30' },
  ],
});
