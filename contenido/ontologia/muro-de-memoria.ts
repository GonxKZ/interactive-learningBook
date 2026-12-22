import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'muro-de-memoria',
  nombre: 'muro de memoria',
  ingles: 'memory wall',
  variantes: ['memory wall'],
  necesidad:
    'Un procesador nuevo puede hacer las cuentas mucho más deprisa y el programa apenas acelerar, porque se pasa el tiempo esperando datos. Hace falta un nombre para ese techo.',
  definicion:
    'Distancia entre la velocidad a la que un procesador puede usar datos y la velocidad a la que la memoria principal puede dárselos, que creció durante décadas porque los procesadores mejoraron más deprisa.',
  frontera:
    'Casi siempre se cuenta como un problema de espera, de *latencia*, y también lo es de cantidad. Con muchos núcleos pidiendo a la vez, lo que se acaba es el ancho de banda. Además, un programa cuyos datos caben en la caché no nota ningún muro.',
  falsosAmigos: [
    {
      palabra: 'cuello de botella de von Neumann',
      idioma: 'es',
      aclaracion:
        'Es la idea de que instrucciones y datos pasan por un mismo camino, uno detrás de otro. El muro dice cuánto cuesta ese camino y cómo empeoró con los años.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'se-distingue-de',
      explicacion:
        'El muro es el problema. La caché es la manera más extendida de esconderlo, y no lo quita.',
    },
    {
      termino: 'latencia',
      vinculo: 'presupone',
      explicacion:
        'Se mide en lo que se tarda en recibir un dato desde que se pide, sobre todo si se cuenta en ciclos del procesador.',
    },
  ],
  citas: [
    {
      recurso: 'cmu-15213-2015-11-memory-hierarchy',
      lugar: 'pp. 41, 65 y 66',
    },
    {
      recurso: 'drepper-2007-memory',
      lugar: '§3, p. 13',
    },
  ],
});
