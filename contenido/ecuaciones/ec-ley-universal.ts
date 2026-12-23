import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-ley-universal',
  titulo: 'Cuánto rinden varios hilos',
  tex: 'C = \\frac{p}{1 + \\sigma \\, (p - 1) + \\kappa \\, p \\, (p - 1)}',
  seLee:
    'Lo que rinden pe hilos es pe partido por uno, más sigma por los otros hilos, más kappa por pe y por los otros hilos.',
  simbolos: [
    {
      id: 'sigma',
      tex: '\\sigma',
      nombre: 'esperar turno',
      seLee: 'sigma',
      queEs: 'Qué parte del trabajo de un hilo hay que hacer de uno en uno.',
      unidad: null,
      minimo: 0,
      maximo: 0.5,
      paso: 0.001,
      inicial: 0.05,
      escala: 'lineal',
    },
    {
      id: 'kappa',
      tex: '\\kappa',
      nombre: 'ponerse de acuerdo',
      seLee: 'kappa',
      queEs: 'Lo que cuesta que dos hilos se pasen lo que comparten, en partes de lo que cuesta el trabajo.',
      unidad: null,
      minimo: 0,
      maximo: 0.1,
      paso: 0.001,
      inicial: 0.02,
      escala: 'lineal',
    },
    {
      id: 'hilos',
      tex: 'p',
      nombre: 'hilos',
      seLee: 'pe',
      queEs: 'Cuántos hilos trabajan a la vez, cada uno en su procesador.',
      unidad: null,
      minimo: 1,
      maximo: 32,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'lo que rinden',
    seLee: 'ce',
    unidad: null,
    queEs: 'Cuántas veces más trabajo sale por segundo que con un solo hilo.',
  },
  calcular: ({ sigma = 0, kappa = 0, hilos = 1 }) =>
    hilos / (1 + sigma * (hilos - 1) + kappa * hilos * (hilos - 1)),
  ejemplo: {
    valores: { sigma: 0.1, kappa: 0.05, hilos: 5 },
    desarrollo: [
      '0,1 · 4 = 0,4',
      '0,05 · 5 · 4 = 1',
      '1 + 0,4 + 1 = 2,4',
      '5 / 2,4 ≈ 2,08',
      'Cinco hilos hacen el trabajo de dos.',
    ],
  },
  limites:
    'Sigma y kappa se sacan de medidas del programa y no cambian con los hilos. Si a partir de cierto número aparece algo nuevo, como dos hilos en un mismo núcleo o una caché que se queda pequeña, la curva medida se va por otro lado.',
  cita: { recurso: 'gunther-2008-usl', lugar: '§2.3, ecuación 5, p. 3' },
};

export default ecuacion;
