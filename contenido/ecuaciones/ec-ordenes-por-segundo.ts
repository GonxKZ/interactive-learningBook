import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-ordenes-por-segundo',
  titulo: 'Cuántas órdenes por segundo salen de un grupo',
  tex: 'R = \\frac{L \\cdot V}{t}',
  seLee:
    'Las órdenes por segundo son las que van en cada lote, por los lotes que hay en marcha a la vez, entre lo que tarda uno.',
  simbolos: [
    {
      id: 'L',
      tex: 'L',
      nombre: 'tamaño del lote',
      seLee: 'ele',
      queEs: 'Cuántas órdenes se juntan en una sola decisión.',
      unidad: ['orden', 'órdenes'],
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 1,
      escala: 'logaritmica',
    },
    {
      id: 'V',
      tex: 'V',
      nombre: 'lotes en marcha',
      seLee: 'uve',
      queEs: 'Cuántas decisiones empieza el líder sin esperar a que acaben las anteriores.',
      unidad: ['lote', 'lotes'],
      minimo: 1,
      maximo: 100,
      paso: 1,
      inicial: 1,
      escala: 'logaritmica',
    },
    {
      id: 't',
      tex: 't',
      nombre: 'lo que tarda una decisión',
      seLee: 'te',
      queEs: 'Desde que el líder la manda hasta que la tiene una mayoría. Son la red y el disco.',
      unidad: ['segundo', 'segundos'],
      minimo: 0.001,
      maximo: 0.2,
      paso: 0.001,
      inicial: 0.01,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'R',
    nombre: 'órdenes por segundo',
    seLee: 'erre',
    unidad: ['orden por segundo', 'órdenes por segundo'],
    queEs: 'Las que puede confirmar el grupo si no le faltan peticiones.',
    escala: 'logaritmica',
  },
  calcular: ({ L = 1, V = 1, t = 1 }) => (L * V) / t,
  ejemplo: {
    valores: { L: 1, V: 1, t: 0.01 },
    desarrollo: [
      'Un disco que tarda 10 milisegundos en guardar son 0,01 segundos.',
      'De una en una y sin adelantar ninguna, 1 / 0,01 son 100 por segundo.',
      'Con lotes de 50 serían 5000, con el mismo disco.',
    ],
  },
  limites:
    'Supone que juntar órdenes no hace más lenta la decisión. Es casi verdad mientras quepan en unos pocos paquetes, y después manda lo que cuesta enviarlas a todas las copias.',
  cita: {
    recurso: '16_lib_2016_google_sre_23_managing_critical_state_consensus',
    lugar: '«Disk Access» y «Batching»',
  },
};

export default ecuacion;
