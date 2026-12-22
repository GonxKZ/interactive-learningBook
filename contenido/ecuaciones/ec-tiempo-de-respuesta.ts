import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-de-respuesta',
  titulo: 'Lo que le quitan a una tarea en un rato',
  tex: 'R_{\\text{nuevo}} = C + \\left\\lceil \\frac{R}{T_u} \\right\\rceil C_u',
  seLee:
    'El nuevo valor de la respuesta es lo que necesita la tarea, más lo que necesita la urgente multiplicado por las veces que llega en ese rato, redondeadas hacia arriba.',
  simbolos: [
    {
      id: 'c',
      tex: 'C',
      nombre: 'cómputo de la tarea',
      seLee: 'ce',
      queEs: 'Lo que necesita del procesador la tarea por la que preguntas.',
      unidad: 'ms',
      minimo: 1,
      maximo: 20,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'r',
      tex: 'R',
      nombre: 'respuesta calculada hasta ahora',
      seLee: 'erre',
      queEs:
        'El valor de la vuelta anterior. En la primera vuelta es lo que necesita la tarea, como si nadie la interrumpiera.',
      unidad: 'ms',
      minimo: 1,
      maximo: 60,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'tu',
      tex: 'T_u',
      nombre: 'periodo de la urgente',
      seLee: 'te sub u',
      queEs: 'Cada cuánto llega la tarea que tiene más prioridad.',
      unidad: 'ms',
      minimo: 1,
      maximo: 40,
      paso: 1,
      inicial: 5,
      escala: 'lineal',
    },
    {
      id: 'cu',
      tex: 'C_u',
      nombre: 'cómputo de la urgente',
      seLee: 'ce sub u',
      queEs: 'Lo que se queda del procesador la tarea urgente cada vez que llega.',
      unidad: 'ms',
      minimo: 1,
      maximo: 20,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'R_{\\text{nuevo}}',
    nombre: 'respuesta de esta vuelta',
    seLee: 'erre nuevo',
    unidad: 'ms',
    queEs:
      'Si sale igual que R, la cuenta ha terminado y ese es el tiempo de respuesta en el peor caso. Si sale más grande, se pone en el sitio de R y se repite.',
  },
  calcular: ({ c = 0, r = 0, tu = 1, cu = 0 }) => c + Math.ceil(r / tu) * cu,
  ejemplo: {
    valores: { c: 4, r: 6, tu: 5, cu: 2 },
    desarrollo: [
      'En 6 ms, una tarea que llega cada 5 llega dos veces: al empezar y en el 5. 6/5 es 1,2, y hacia arriba son 2.',
      'Dos veces por 2 ms son 4 ms que se lleva la urgente.',
      '4 + 4 = 8 ms. Como 8 no es 6, hay que dar otra vuelta.',
    ],
  },
  limites:
    'Está escrita para una sola tarea más urgente. Con varias se suma un término igual por cada una. Supone que todas llegan a la vez, que es el peor momento, y que nadie espera un mutex.',
  cita: {
    recurso: 'liu-layland-1973-hard-real-time',
    lugar: '§4, teorema 1, p. 49 de la revista (4 del PDF)',
  },
};

export default ecuacion;
