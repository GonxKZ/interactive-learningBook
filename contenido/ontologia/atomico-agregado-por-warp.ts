import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'atomico-agregado-por-warp',
  nombre: 'atómico agregado por warp',
  ingles: 'warp-aggregated atomic',
  variantes: ['atómico agregado', 'warp-aggregated atomic', 'atomics agregados'],
  necesidad:
    'Los 32 carriles de un warp suman en el mismo contador. Son 32 operaciones sobre una dirección, y la memoria las hace de una en una.',
  definicion:
    'Un solo atómico en nombre de todos los carriles de un warp que iban al mismo sitio. Se juntan antes sus sumandos y, si hace falta, se reparte después lo que devuelve.',
  frontera:
    'Quita como mucho 31 de cada 32. Los warps siguen compitiendo entre ellos, y si cada carril va a una dirección distinta no hay nada que juntar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'operacion-atomica',
      vinculo: 'es-un',
      explicacion: 'Es un atómico corriente que lleva la suma de varios hilos.',
    },
    {
      termino: 'shuffle-de-warp',
      vinculo: 'se-implementa-con',
      explicacion:
        'Cuando se usa el valor devuelto, el carril que ha hecho el atómico se lo pasa a los demás con un barajado.',
    },
    {
      termino: 'privatizacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La privatización junta las sumas de un bloque o de un hilo durante todo el trabajo. Esta junta las de un warp en un instante.',
    },
  ],
  citas: [
    { recurso: '17-2017-harris-cooperative-groups', lugar: '§Discovering Thread Concurrency' },
    { recurso: '17-2018-lin-warp-level-primitives', lugar: '§Opportunistic Warp-level Programming' },
  ],
});
