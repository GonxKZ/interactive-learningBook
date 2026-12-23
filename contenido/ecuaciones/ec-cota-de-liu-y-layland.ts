import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-cota-de-liu-y-layland',
  titulo: 'Hasta dónde se puede asegurar sin mirar más',
  tex: 'U_{\\max} = m \\left( 2^{\\frac{1}{m}} - 1 \\right)',
  seLee: 'La cota es eme por la raíz emésima de dos, menos uno.',
  simbolos: [
    {
      id: 'm',
      tex: 'm',
      nombre: 'número de tareas',
      seLee: 'eme',
      queEs: 'Cuántas tareas periódicas se reparten el procesador.',
      unidad: ['tarea', 'tareas'],
      minimo: 1,
      maximo: 50,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'U_{\\max}',
    nombre: 'cota de la utilización',
    seLee: 'u sub máx',
    unidad: null,
    queEs:
      'Si las tareas piden entre todas esta parte del procesador o menos, con prioridades por frecuencia llegan siempre a su plazo.',
  },
  calcular: ({ m = 1 }) => m * (2 ** (1 / m) - 1),
  ejemplo: {
    valores: { m: 3 },
    desarrollo: [
      'Con tres tareas hace falta la raíz cúbica de dos, que es 1,26.',
      '1,26 − 1 = 0,26.',
      '3 × 0,26 = 0,78. Hasta el 78 % del procesador, caben seguro.',
    ],
  },
  limites:
    'Supone tareas periódicas e independientes, con el plazo al final de su periodo y las prioridades puestas por frecuencia. Pasarse de la cota no quiere decir que no quepan. Con muchas tareas el resultado se acerca al logaritmo neperiano de 2, que es 0,693.',
  cita: {
    recurso: 'liu-layland-1973-hard-real-time',
    lugar: '§5, teorema 5, p. 54 de la revista (9 del PDF)',
  },
};

export default ecuacion;
