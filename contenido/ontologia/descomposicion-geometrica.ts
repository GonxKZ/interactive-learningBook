import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'descomposicion-geometrica',
  nombre: 'descomposición geométrica',
  ingles: 'geometric decomposition',
  variantes: ['geometric decomposition', 'descomposición en dominios', 'domain decomposition'],
  necesidad:
    'Hay una rejilla enorme y cada punto se calcula mirando a sus vecinos. Los puntos no son independientes, pero casi todos tienen a los vecinos muy cerca.',
  definicion:
    'Cortar una estructura de datos en trozos seguidos, dar uno a cada [[hilo|hilo]] o a cada máquina y que solo se comuniquen por los bordes.',
  frontera:
    'Sirve mientras cada trozo tenga mucho más dentro que en el borde. Si unos trozos cuestan mucho más que otros, repartirlos una sola vez al principio deja a unos esperando a otros.',
  falsosAmigos: [
    {
      palabra: 'divide y vencerás',
      idioma: 'es',
      aclaracion:
        'Ahí se corta el problema en otros más pequeños de la misma clase, y se sigue cortando. Aquí se cortan los datos, una vez.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'zona-halo',
      vinculo: 'se-implementa-con',
      explicacion: 'Es lo que cada trozo necesita ver de los de al lado.',
    },
    {
      termino: 'barrera-de-hilos',
      vinculo: 'se-implementa-con',
      explicacion: 'Con memoria común, basta con esperar a que los vecinos hayan escrito sus bordes.',
    },
    {
      termino: 'maestro-y-trabajadores',
      vinculo: 'alternativa-a',
      explicacion: 'Conviene cuando los trozos no cuestan lo mismo.',
    },
  ],
  citas: [
    { recurso: '16_pap_2005_massingill_mattson_sanders_parallel_pattern_language_plpp', lugar: 'p. 3 y 19' },
  ],
});
