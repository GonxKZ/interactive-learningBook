import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-bits-por-clave',
  titulo: 'Los bits que cuesta equivocarse poco',
  tex: 'b = c \\cdot \\log_2 \\frac{100}{f}',
  seLee:
    'Los bits por clave son lo que gasta de más la estructura multiplicado por las veces que hay que partir el cien por cien por la mitad hasta llegar a la tasa que se quiere.',
  simbolos: [
    {
      id: 'tasa',
      tex: 'f',
      nombre: 'la tasa de falsos positivos',
      seLee: 'efe',
      queEs: 'De cada cien preguntas por algo que no está, cuántas se contestan con un «quizá».',
      unidad: '%',
      minimo: 0.01,
      maximo: 50,
      paso: 0.01,
      inicial: 1,
      escala: 'logaritmica',
    },
    {
      id: 'gasto',
      tex: 'c',
      nombre: 'lo que gasta la estructura',
      seLee: 'ce',
      queEs:
        'Cuánto ocupa comparada con lo mínimo. 1 es la cota, 1,125 un binary fuse, 1,23 un xor y 1,44 un filtro de Bloom.',
      unidad: 'veces',
      minimo: 1,
      maximo: 2,
      paso: 0.005,
      inicial: 1.44,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'b',
    nombre: 'los bits por clave',
    seLee: 'be',
    unidad: 'bits',
    queEs: 'Lo que ocupa el filtro entre las claves que tiene.',
  },
  calcular: ({ tasa = 1, gasto = 1.44 }) => gasto * Math.log2(100 / tasa),
  ejemplo: {
    valores: { tasa: 1, gasto: 1.44 },
    desarrollo: [
      'Una de cada cien es 100/1, y el logaritmo en base dos de cien es 6,64.',
      'Ese es el mínimo para cualquier filtro que falle un 1 %.',
      'Uno de Bloom gasta 1,44 veces eso, 9,57 bits por clave.',
    ],
  },
  limites:
    'La cota supone que las claves posibles son muchísimas más que las guardadas, y los demás valores, que el conjunto es grande. El filtro de cuco no cabe en esta forma, porque gasta tres bits fijos por clave además de los del logaritmo.',
  cita: { recurso: 'graf-lemire-2022-binary-fuse', lugar: 'figura 1, p. 6' },
};

export default ecuacion;
