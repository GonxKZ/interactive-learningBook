import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-utilizacion',
  titulo: 'Qué parte del procesador piden dos tareas',
  tex: 'U = \\frac{C_1}{T_1} + \\frac{C_2}{T_2}',
  seLee:
    'La utilización es lo que necesita la primera tarea partido por su periodo, más lo que necesita la segunda partido por el suyo.',
  simbolos: [
    {
      id: 'c1',
      tex: 'C_1',
      nombre: 'cómputo de la primera',
      seLee: 'ce sub uno',
      queEs: 'Lo que necesita del procesador la primera tarea cada vez que le toca, en el peor caso.',
      unidad: 'ms',
      minimo: 1,
      maximo: 20,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 't1',
      tex: 'T_1',
      nombre: 'periodo de la primera',
      seLee: 'te sub uno',
      queEs: 'Lo que pasa entre un trabajo de la primera tarea y el siguiente.',
      unidad: 'ms',
      minimo: 1,
      maximo: 40,
      paso: 1,
      inicial: 5,
      escala: 'lineal',
    },
    {
      id: 'c2',
      tex: 'C_2',
      nombre: 'cómputo de la segunda',
      seLee: 'ce sub dos',
      queEs: 'Lo que necesita del procesador la segunda tarea cada vez que le toca, en el peor caso.',
      unidad: 'ms',
      minimo: 1,
      maximo: 20,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 't2',
      tex: 'T_2',
      nombre: 'periodo de la segunda',
      seLee: 'te sub dos',
      queEs: 'Lo que pasa entre un trabajo de la segunda tarea y el siguiente.',
      unidad: 'ms',
      minimo: 1,
      maximo: 40,
      paso: 1,
      inicial: 7,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'U',
    nombre: 'utilización',
    seLee: 'u',
    unidad: null,
    queEs:
      'La parte del tiempo del procesador que piden entre las dos. Con 1 lo piden entero y con más de 1 no hay ningún orden con el que quepan.',
  },
  calcular: ({ c1 = 0, t1 = 1, c2 = 0, t2 = 1 }) => c1 / t1 + c2 / t2,
  ejemplo: {
    valores: { c1: 2, t1: 5, c2: 4, t2: 7 },
    desarrollo: [
      'La primera pide 2 ms de cada 5, y 2/5 = 0,4.',
      'La segunda pide 4 ms de cada 7, y 4/7 = 0,571.',
      '0,4 + 0,571 = 0,971. Entre las dos piden el 97,1 % del procesador.',
    ],
  },
  limites:
    'Cuenta solo el trabajo de las tareas. Lo que tarda el procesador en cambiar de una a otra, el tic y las interrupciones se suman al cómputo de cada una o se tratan como una tarea más. Con más tareas se añade un cociente por cada una.',
  cita: { recurso: 'liu-layland-1973-hard-real-time', lugar: '§5, p. 51 de la revista (6 del PDF)' },
};

export default ecuacion;
