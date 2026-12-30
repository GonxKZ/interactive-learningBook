import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rayo',
  nombre: 'rayo',
  ingles: 'ray',
  variantes: ['rayos'],
  necesidad:
    'Para saber qué se ve en un píxel, o si a un punto le llega la luz, hay que preguntar qué hay en una dirección.',
  definicion:
    'Un punto de partida, una dirección y el trozo de recta que interesa, entre una distancia mínima y una máxima. Lo que caiga fuera de ese trozo no cuenta.',
  frontera:
    'No tiene grosor. Lo que pasa entre dos rayos no lo ve ninguno, y por eso una sola muestra por píxel deja escalones en los bordes.',
  falsosAmigos: [
    {
      palabra: 'beam',
      idioma: 'en',
      aclaracion: 'Es un haz, con anchura. Los que se lanzan aquí son líneas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estructura-de-aceleracion',
      vinculo: 'se-implementa-con',
      explicacion: 'Sin ella habría que compararlo con todos los triángulos.',
    },
    {
      termino: 'caja-envolvente-alineada',
      vinculo: 'presupone',
      explicacion: 'Es lo primero contra lo que se prueba.',
    },
  ],
  citas: [{ recurso: '15_lib_2019_haines_akenine_moller_ray_tracing_gems_1', lugar: 'pp. 56 y 57' }],
});
