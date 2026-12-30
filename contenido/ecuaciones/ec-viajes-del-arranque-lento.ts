import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-viajes-del-arranque-lento',
  titulo: 'Cuántas ráfagas hacen falta para enviar un archivo',
  tex: 'k = \\left\\lceil \\log_2 \\left( \\frac{N}{W} + 1 \\right) \\right\\rceil',
  seLee:
    'Las ráfagas son el logaritmo en base dos de los segmentos del archivo entre los de la primera ráfaga, más uno, redondeado hacia arriba.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'segmentos del archivo',
      seLee: 'ene',
      queEs: 'El tamaño del archivo entre lo que cabe en un segmento, que suelen ser 1460 bytes.',
      unidad: null,
      minimo: 1,
      maximo: 100_000,
      paso: 1,
      inicial: 45,
      escala: 'logaritmica',
    },
    {
      id: 'W',
      tex: 'W',
      nombre: 'ventana inicial',
      seLee: 'uve doble',
      queEs: 'Cuántos segmentos se mandan en la primera ráfaga. En Linux son 10.',
      unidad: null,
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'k',
    nombre: 'ráfagas',
    seLee: 'ka',
    unidad: null,
    queEs: 'Entre una ráfaga y la siguiente pasa una ida y vuelta entera.',
  },
  calcular: ({ N = 1, W = 1 }) => Math.ceil(Math.log2(N / W + 1)),
  ejemplo: {
    valores: { N: 45, W: 10 },
    desarrollo: [
      'En k ráfagas que se doblan se envían W + 2W + 4W…, que suman W × (2ᵏ − 1).',
      '64 KB son 45 segmentos. 45 entre 10, más 1, son 5,5.',
      'El logaritmo en base dos de 5,5 es 2,46. Hacia arriba, 3 ráfagas.',
      'Con dos se habrían enviado 30, y con tres caben hasta 70.',
    ],
  },
  limites:
    'Supone que no se pierde nada, que la ventana de recepción no estorba, que la ventana se dobla entera en cada vuelta y que las ráfagas salen en un instante. En una línea lenta o con un archivo muy grande, el ancho de banda llena la espera y la cuenta deja de valer.',
  cita: {
    recurso: '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp',
    lugar: '«Slow-Start»',
  },
};

export default ecuacion;
