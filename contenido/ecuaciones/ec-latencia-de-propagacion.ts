import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const LUZ = 299.792458;

const ecuacion: Ecuacion = {
  id: 'ec-latencia-de-propagacion',
  titulo: 'Lo que tarda la luz en llegar por la fibra',
  tex: 't = \\frac{d \\cdot n}{c},\\quad c = 299{,}79',
  seLee:
    'El tiempo es la distancia por el índice de refracción, dividido entre la velocidad de la luz en el vacío, que es de 299,79 kilómetros por milisegundo.',
  simbolos: [
    {
      id: 'd',
      tex: 'd',
      nombre: 'distancia',
      seLee: 'de',
      queEs: 'Los kilómetros de cable entre un extremo y el otro.',
      unidad: 'km',
      minimo: 1,
      maximo: 20_000,
      paso: 1,
      inicial: 5585,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'índice de refracción',
      seLee: 'ene',
      queEs: 'Cuántas veces más despacio va la luz en ese material que en el vacío.',
      unidad: null,
      minimo: 1,
      maximo: 1.6,
      paso: 0.01,
      inicial: 1.5,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'latencia de propagación',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Lo que tarda cada bit en la ida. Para la ida y la vuelta hay que doblarlo.',
  },
  calcular: ({ d = 0, n = 1 }) => (d * n) / LUZ,
  ejemplo: {
    valores: { d: 5585, n: 1.5 },
    desarrollo: [
      'De Nueva York a Londres hay 5585 km, y el índice de la fibra es más o menos 1,5.',
      '5585 × 1,5 da 8377,5. Es como si la luz recorriera esa distancia en el vacío.',
      '8377,5 entre 299,79 kilómetros por milisegundo son 27,9 ms.',
      'La ida y la vuelta son 55,9 ms, que en la tabla están como 56.',
    ],
  },
  limites:
    'Vale para un cable de esa longitud y nada más. No cuenta lo que se tarda en poner los bits en el cable, ni los routers, ni las colas. El cable de verdad es siempre más largo que la línea recta.',
  cita: {
    recurso: '16_lib_2013_grigorik_hpbn_01_latency_and_bandwidth',
    lugar: '«Speed of Light and Propagation Latency» y tabla 1-1',
  },
};

export default ecuacion;
