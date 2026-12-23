import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-allreduce-en-anillo',
  titulo: 'Lo que tarda un AllReduce en anillo',
  tex: 'T = \\dfrac{2\\,(p - 1)}{1000}\\left(\\alpha + \\dfrac{1000\\,S}{p \\cdot B}\\right)',
  seLee:
    'Son dos vueltas al anillo, y en cada una hay un mensaje menos que tarjetas. Cada mensaje cuesta un tiempo fijo y lo que tarde en pasar su trozo.',
  simbolos: [
    {
      id: 'p',
      tex: 'p',
      nombre: 'Tarjetas',
      seLee: 'pe',
      queEs: 'Cuántas GPU suman.',
      unidad: null,
      minimo: 2,
      maximo: 64,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
    {
      id: 'S',
      tex: 'S',
      nombre: 'Tamaño',
      seLee: 'ese',
      queEs: 'Los datos que pone cada tarjeta.',
      unidad: 'MB',
      minimo: 0.01,
      maximo: 20000,
      paso: 0.01,
      inicial: 1073.74,
      escala: 'logaritmica',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'Caudal del enlace',
      seLee: 'be',
      queEs:
        'Lo que pasa por segundo en un sentido. El PCIe de este portátil da 13,4, y los NVLink de una H100, 450.',
      unidad: 'GB/s',
      minimo: 1,
      maximo: 900,
      paso: 0.1,
      inicial: 13.4,
      escala: 'logaritmica',
    },
    {
      id: 'a',
      tex: '\\alpha',
      nombre: 'Latencia',
      seLee: 'alfa',
      queEs: 'Lo que cuesta un mensaje aunque vaya vacío.',
      unidad: 'µs',
      minimo: 0,
      maximo: 100,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'Tiempo',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Desde que empiezan hasta que todas tienen la suma.',
  },
  calcular: ({ p = 8, S = 1073.74, B = 13.4, a = 10 }) => ((2 * (p - 1)) / 1000) * (a + (1000 * S) / (p * B)),
  ejemplo: {
    valores: { p: 8, S: 1073.74, B: 13.4, a: 10 },
    desarrollo: ['14 / 1000 · (10 + 1 073 740 / 107,2)', '0,014 · 10 026', '140 ms'],
  },
  limites:
    'Supone que el vector se parte en trozos iguales, que todos los enlaces son iguales y que se puede mandar y recibir a la vez. No cuenta lo que se tarda en sumar.',
  cita: { recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: 'págs. 281 a 284' },
};

export default ecuacion;
