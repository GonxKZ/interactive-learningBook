import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-descarga-de-un-condensador',
  titulo: 'Cuánta carga queda',
  tex: 'Q = Q_0 \\, e^{-\\frac{t}{R C}}',
  seLee:
    'La carga que queda es la que había al empezar por e elevado a menos el tiempo partido por el producto de la resistencia y la capacidad.',
  simbolos: [
    {
      id: 'q0',
      tex: 'Q_0',
      nombre: 'carga inicial',
      seLee: 'cu sub cero',
      queEs: 'Los electrones que hay en el condensador recién cargado.',
      unidad: ['electrón', 'electrones'],
      minimo: 1000,
      maximo: 100000,
      paso: 1000,
      inicial: 30000,
      escala: 'lineal',
    },
    {
      id: 't',
      tex: 't',
      nombre: 'tiempo',
      seLee: 'te',
      queEs: 'Lo que ha pasado desde la última vez que alguien rellenó la celda.',
      unidad: 'ms',
      minimo: 0,
      maximo: 500,
      paso: 1,
      inicial: 64,
      escala: 'lineal',
    },
    {
      id: 'r',
      tex: 'R',
      nombre: 'resistencia',
      seLee: 'erre',
      queEs:
        'Lo que se opone el camino a que salga la carga. Con el transistor cortado es altísima, y con el transistor conduciendo baja muchísimo.',
      unidad: 'TΩ',
      minimo: 0.1,
      maximo: 20,
      paso: 0.1,
      inicial: 2,
      escala: 'logaritmica',
    },
    {
      id: 'c',
      tex: 'C',
      nombre: 'capacidad',
      seLee: 'ce',
      queEs: 'La carga que admite el condensador por cada voltio. Cuanto más pequeña es la celda, menos.',
      unidad: 'fF',
      minimo: 1,
      maximo: 100,
      paso: 1,
      inicial: 25,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'Q',
    nombre: 'carga que queda',
    seLee: 'cu',
    unidad: ['electrón', 'electrones'],
    queEs: 'Los electrones que siguen en el condensador al cabo de ese tiempo.',
  },
  // Un teraohmio por un femtofaradio es un milisegundo, así que R · C sale ya en milisegundos.
  calcular: ({ q0 = 0, t = 0, r = 1, c = 1 }) => q0 * Math.exp(-t / (r * c)),
  ejemplo: {
    valores: { q0: 30000, t: 50, r: 2, c: 25 },
    desarrollo: [
      'Un teraohmio por un femtofaradio es un milisegundo, así que 2 × 25 = 50 ms.',
      'El tiempo partido por esos 50 ms es 50 / 50 = 1.',
      'e⁻¹ vale 0,368. Queda algo más de la tercera parte.',
      '30\u202f000 × 0,368 = 11\u202f040 electrones, más o menos.',
    ],
  },
  limites:
    'Vale para un condensador que se vacía por un camino de resistencia fija. En una celda hay varias fugas, dependen de la temperatura y cambian mucho de una celda a otra. La resistencia de partida y el orden de los electrones son los que da Drepper; la capacidad es un ejemplo dentro del margen que él indica, así que el resultado enseña la forma de la curva y no lo que aguanta un chip concreto.',
  cita: { recurso: 'drepper-2007-memory', lugar: '§2.1.2, p. 6' },
};

export default ecuacion;
