import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paralelismo-de-tensores',
  nombre: 'paralelismo de tensores',
  ingles: 'tensor parallelism',
  variantes: ['tensor parallelism', 'paralelismo de modelo dentro de una capa'],
  necesidad:
    'Con una copia del modelo en cada tarjeta, el modelo tiene que caber en una. Si una sola capa ya es muy grande, hay que partirla.',
  definicion:
    'Reparto en el que cada GPU guarda un trozo de cada matriz de pesos y hace su parte de cada multiplicación. Los trozos del resultado se juntan o se suman con una [[operacion-colectiva|operación colectiva]].',
  frontera: 'Se habla dentro de cada capa, varias veces por paso, así que pide enlaces rápidos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paralelismo-por-etapas',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí cada GPU tiene capas enteras. Aquí, un trozo de todas.',
    },
    {
      termino: 'teselado',
      vinculo: 'se-distingue-de',
      explicacion: 'La matriz se parte igual, y cada trozo vive en otra memoria.',
    },
  ],
  citas: [{ recurso: '17-2019-shoeybi-megatron-lm-tensor-parallelism', lugar: 'pág. 4' }],
});
