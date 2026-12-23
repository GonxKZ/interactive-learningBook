import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'suma-de-prefijos-segmentada',
  nombre: 'suma de prefijos segmentada',
  ingles: 'segmented scan',
  variantes: ['segmented scan', 'suma segmentada'],
  necesidad:
    'Hay muchas listas de tamaños muy distintos, puestas una detrás de otra, y se quieren los prefijos de cada una. Con un hilo por lista, los de las cortas acaban enseguida y se quedan mirando.',
  definicion:
    'Suma de prefijos en la que la cuenta vuelve a empezar en ciertos sitios, señalados con una bandera. Se calcula como una suma de prefijos normal sobre parejas de bandera y valor, con una operación que olvida lo anterior cuando encuentra una bandera.',
  frontera:
    'Los trozos se tienen que tocar. Si los elementos de una lista están repartidos por el vector, antes hay que juntarlos.',
  falsosAmigos: [
    {
      palabra: 'segmento',
      idioma: 'es',
      aclaracion: 'Aquí es un tramo de una lista, y no los segmentos de memoria de un proceso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'suma-de-prefijos-paralela',
      vinculo: 'es-un',
      explicacion: 'Cambia la operación, y el algoritmo es el mismo.',
    },
  ],
  citas: [{ recurso: '17-2025-stanford-cs149-dataparallel', lugar: 'diap. 27 a 30' }],
});
