import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-operaciones-por-byte',
  titulo: 'Lo más deprisa que se puede calcular con lo que llega',
  tex: 'R = \\min\\left(C,\\; I \\cdot B\\right)',
  seLee:
    'El ritmo es el menor de dos números, el del cálculo y el producto de las operaciones por byte por el ancho de banda.',
  simbolos: [
    {
      id: 'calculo',
      tex: 'C',
      nombre: 'ritmo de cálculo',
      seLee: 'ce',
      queEs: 'Las operaciones por segundo que hace el procesador cuando no le falta ningún dato.',
      unidad: 'miles de millones de operaciones por segundo',
      minimo: 1,
      maximo: 20000,
      paso: 1,
      inicial: 18,
      escala: 'logaritmica',
    },
    {
      id: 'intensidad',
      tex: 'I',
      nombre: 'operaciones por byte',
      seLee: 'i',
      queEs: 'Cuántas operaciones hace el programa con cada byte que tiene que ir a buscar.',
      unidad: null,
      minimo: 0.01,
      maximo: 1000,
      paso: 0.01,
      inicial: 1,
      escala: 'logaritmica',
    },
    {
      id: 'ancho',
      tex: 'B',
      nombre: 'ancho de banda',
      seLee: 'be mayúscula',
      queEs: 'Los bytes por segundo que da el camino por el que llegan los datos.',
      unidad: 'GB/s',
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 15,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'R',
    nombre: 'ritmo alcanzable',
    seLee: 'erre',
    unidad: 'miles de millones de operaciones por segundo',
    queEs: 'Lo más que se puede esperar. Un programa real se queda en esa cifra o por debajo.',
  },
  calcular: ({ calculo = 0, intensidad = 0, ancho = 0 }) => Math.min(calculo, intensidad * ancho),
  ejemplo: {
    valores: { calculo: 18, intensidad: 1, ancho: 15 },
    desarrollo: [
      'Son números parecidos a los del Opteron X2 del artículo, con 17,6 y 15.',
      'Con una operación por byte, la memoria deja hacer 1 × 15 = 15. El procesador podría con 18, y manda la memoria.',
      'Con dos operaciones por byte, 2 × 15 = 30. El procesador no pasa de 18, y ahora manda él.',
      'El cambio está en 18 / 15 = 1,2 operaciones por byte.',
    ],
  },
  limites:
    'Es un techo, y no una predicción. Supone que los datos se piden con antelación suficiente, que se aprovecha todo lo que llega en cada línea y que copiar y calcular ocurren a la vez.',
  cita: { recurso: 'williams-waterman-patterson-2008-roofline', lugar: '§3, pp. 1-2' },
};

export default ecuacion;
