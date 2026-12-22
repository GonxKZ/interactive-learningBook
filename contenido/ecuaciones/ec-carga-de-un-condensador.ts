import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-carga-de-un-condensador',
  titulo: 'Cómo sube la tensión de un hilo que se está cargando',
  tex: 'v = V \\cdot \\left(1 - e^{-t / (R \\cdot C)}\\right)',
  seLee:
    'La tensión del hilo es la de la alimentación por uno menos e elevado a menos el tiempo partido por el producto de la resistencia y la capacidad.',
  simbolos: [
    {
      id: 'V',
      tex: 'V',
      nombre: 'tensión de la alimentación',
      seLee: 'uve mayúscula',
      queEs: 'Hasta dónde subiría el hilo si se le diera todo el tiempo del mundo.',
      unidad: 'V',
      minimo: 0.5,
      maximo: 3.3,
      paso: 0.1,
      inicial: 1,
      escala: 'lineal',
    },
    {
      id: 't',
      tex: 't',
      nombre: 'tiempo',
      seLee: 'te',
      queEs: 'Lo que ha pasado desde que el transistor empezó a conducir.',
      unidad: 'ps',
      minimo: 0,
      maximo: 100,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
    {
      id: 'R',
      tex: 'R',
      nombre: 'resistencia',
      seLee: 'erre',
      queEs: 'Lo que se opone a la corriente el transistor que está conduciendo, junto con el cable.',
      unidad: 'kΩ',
      minimo: 1,
      maximo: 100,
      paso: 1,
      inicial: 10,
      escala: 'logaritmica',
    },
    {
      id: 'C',
      tex: 'C',
      nombre: 'capacidad',
      seLee: 'ce',
      queEs:
        'Cuánta carga hace falta para que el hilo suba un voltio. Crece con cada puerta que cuelga de él.',
      unidad: 'fF',
      minimo: 0.1,
      maximo: 10,
      paso: 0.1,
      inicial: 1,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'v',
    nombre: 'tensión del hilo',
    seLee: 'uve minúscula',
    unidad: 'V',
    queEs: 'La que hay en el hilo en ese momento. La puerta siguiente leerá un 1 cuando pase de su límite.',
  },
  // Un kiloohmio por un femtofaradio es justo un picosegundo, así que las unidades se van solas.
  calcular: ({ V = 0, t = 0, R = 1, C = 1 }) => V * (1 - Math.exp(-t / (R * C))),
  ejemplo: {
    valores: { V: 1, t: 10, R: 10, C: 1 },
    desarrollo: ['1 · (1 − e^(−10 / (10 · 1)))', '1 − e^(−1)', '1 − 0,368', '0,632 V'],
  },
  limites:
    'Supone que la resistencia no cambia. La de un transistor cambia mientras el hilo sube, así que la curva de un chip no tiene justo esta forma, pero también se acerca al final cada vez más despacio.',
  cita: { recurso: 'drepper-2007-memory', lugar: '§2.1.2, fórmulas de carga y descarga y figura 2.6' },
};

export default ecuacion;
