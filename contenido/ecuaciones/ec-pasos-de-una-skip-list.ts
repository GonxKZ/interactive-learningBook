import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-pasos-de-una-skip-list',
  titulo: 'Pasos de una búsqueda en una skip list',
  tex: 'C = \\dfrac{\\log_{1/p} n}{p} + \\dfrac{1}{1 - p}',
  seLee: 'El tope de los pasos es el número de pisos partido por p, más uno partido por uno menos p.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'claves',
      seLee: 'ene',
      queEs: 'Cuántas claves hay en la lista.',
      unidad: null,
      minimo: 2,
      maximo: 1_000_000_000,
      paso: 1,
      inicial: 1_000_000,
      escala: 'logaritmica',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'parte que sube',
      seLee: 'pe',
      queEs: 'La probabilidad de que un nodo que está en un piso esté también en el de encima.',
      unidad: null,
      minimo: 0.05,
      maximo: 0.9,
      paso: 0.01,
      inicial: 0.5,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'tope de los pasos',
    seLee: 'ce',
    unidad: null,
    queEs: 'Lo más que se avanza y se baja en una búsqueda, de media.',
  },
  calcular: ({ n = 1_000_000, p = 0.5 }) => Math.log(n) / Math.log(1 / p) / p + 1 / (1 - p),
  ejemplo: {
    valores: { n: 1_000_000, p: 0.5 },
    desarrollo: ['log₂(1 000 000) / 0,5 + 1 / 0,5', '39,86 + 2', '41,86'],
  },
  limites:
    'Es una media sobre las tiradas de la moneda. Una búsqueda suelta puede dar más pasos, y con mala suerte muchos más.',
  cita: { recurso: 'pugh-1990-skiplists', lugar: 'p. 4' },
};

export default ecuacion;
