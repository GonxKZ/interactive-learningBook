import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-limite-de-un-fotograma',
  titulo: 'Lo menos que puede tardar un fotograma',
  tex: 't \\geq \\max\\!\\left(\\frac{w}{p},\\; c\\right)',
  seLee:
    'El tiempo es, como poco, el mayor de dos, el trabajo repartido entre los núcleos y el camino crítico.',
  simbolos: [
    {
      id: 'w',
      tex: 'w',
      nombre: 'todo el trabajo',
      seLee: 'uve doble',
      queEs: 'Lo que tardaría un solo núcleo.',
      unidad: 'ms',
      minimo: 10,
      maximo: 400,
      paso: 1,
      inicial: 100,
      escala: 'lineal',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'los núcleos',
      seLee: 'pe',
      queEs: 'Los que se pueden dedicar al juego.',
      unidad: 'núcleos',
      minimo: 1,
      maximo: 32,
      paso: 1,
      inicial: 6,
      escala: 'lineal',
    },
    {
      id: 'c',
      tex: 'c',
      nombre: 'el camino crítico',
      seLee: 'ce',
      queEs: 'La cadena más larga de trabajos en la que cada uno espera al anterior.',
      unidad: 'ms',
      minimo: 1,
      maximo: 100,
      paso: 0.25,
      inicial: 24.75,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'lo menos que puede tardar',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Más núcleos bajan el primer número y dejan igual el segundo.',
  },
  calcular: ({ w = 100, p = 6, c = 24.75 }) => Math.max(w / p, c),
  ejemplo: {
    valores: { w: 100, p: 6, c: 24.75 },
    desarrollo: ['el mayor de 100 / 6 y 24,75', 'el mayor de 16,67 y 24,75', '24,75 ms'],
  },
  limites:
    'Es un suelo, y llegar a él casi nunca se puede. El fotograma del principio tarda 30, porque los trabajos que se pueden repartir no siempre llegan cuando hay núcleos libres.',
  cita: { recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers', lugar: 'pp. 50 y 54' },
};

export default ecuacion;
