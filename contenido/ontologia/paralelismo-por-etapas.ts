import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paralelismo-por-etapas',
  nombre: 'paralelismo por etapas',
  ingles: 'pipeline parallelism',
  variantes: ['pipeline parallelism', 'paralelismo en tubería'],
  necesidad:
    'Partir cada matriz obliga a hablar muchas veces por capa. Si las GPU están lejos, conviene que se manden menos cosas.',
  definicion:
    'Reparto en el que cada GPU se queda con unas cuantas capas seguidas y le pasa el resultado a la siguiente. Para que no esperen unas a otras, el lote se divide en trozos que van entrando en fila.',
  frontera:
    'Al principio y al final de cada lote hay tarjetas paradas. Con más trozos el hueco es menor, pero no desaparece.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'segmentacion-de-instrucciones',
      vinculo: 'se-distingue-de',
      explicacion:
        'La idea es la misma. Allí cada etapa es una parte de una instrucción, y aquí, unas cuantas capas.',
    },
  ],
  citas: [{ recurso: '17-2025-stanford-cs149-ai-datacenter-multi-gpu', lugar: 'diapositivas 42 y 43' }],
});
