import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-quicksort-al-azar',
  titulo: 'Quicksort con el pivote al azar',
  tex: 'C = 2\\,n \\ln n',
  seLee: 'Las comparaciones son dos por ene por el logaritmo natural de ene.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'elementos',
      seLee: 'ene',
      queEs: 'Todos distintos, en cualquier orden.',
      unidad: null,
      minimo: 2,
      maximo: 100000000,
      paso: 1,
      inicial: 1000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'comparaciones',
    seLee: 'ce',
    unidad: null,
    queEs: 'La media de muchas veces no pasa de aquí.',
  },
  calcular: ({ n = 1000 }) => 2 * n * Math.log(n),
  ejemplo: {
    valores: {
      n: 1000,
    },
    desarrollo: ['2 · 1000 · ln 1000', '2000 · 6,908', '13 816'],
  },
  limites:
    'Es un tope para la media. Una vez concreta puede pasarse, y con muchos elementos casi nunca se aleja.',
  cita: {
    recurso: 'mehlhorn-sanders-2007-toolbox',
    lugar: 'p. 110, teorema 18',
  },
};

export default ecuacion;
