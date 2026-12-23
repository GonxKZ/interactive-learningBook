import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-rechazo-en-el-cliente',
  titulo: 'La moneda que tira el cliente',
  tex: 'm = \\min\\left(1,\\ \\frac{K \\cdot A + 1}{P + 1}\\right)',
  seLee:
    'La probabilidad de mandar una petición es K veces las aceptadas entre las que se quisieron hacer, con un 1 arriba y otro abajo, y nunca más de uno.',
  simbolos: [
    {
      id: 'peticiones',
      tex: 'P',
      nombre: 'las que se han querido hacer',
      seLee: 'pe',
      queEs: 'En los dos últimos minutos, contando las que el cliente ha tirado él mismo.',
      unidad: ['petición', 'peticiones'],
      minimo: 1,
      maximo: 120000,
      paso: 1,
      inicial: 48000,
      escala: 'logaritmica',
    },
    {
      id: 'aceptadas',
      tex: 'A',
      nombre: 'las aceptadas',
      seLee: 'a',
      queEs: 'De esas, las que el servidor ha aceptado, también en dos minutos.',
      unidad: ['petición', 'peticiones'],
      minimo: 1,
      maximo: 120000,
      paso: 1,
      inicial: 12000,
      escala: 'logaritmica',
    },
    {
      id: 'veces',
      tex: 'K',
      nombre: 'el margen',
      seLee: 'ka',
      queEs: 'Cuántas veces más de las aceptadas se siguen intentando sin tirar ninguna.',
      unidad: ['vez', 'veces'],
      minimo: 1.1,
      maximo: 4,
      paso: 0.1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'm',
    nombre: 'la probabilidad de mandarla',
    seLee: 'eme',
    unidad: null,
    queEs: 'Con 1 se mandan todas. Con 0,5, una de cada dos.',
    escala: 'lineal',
  },
  calcular: ({ peticiones = 1, aceptadas = 1, veces = 2 }) =>
    Math.min(1, (veces * aceptadas + 1) / (peticiones + 1)),
  ejemplo: {
    valores: { peticiones: 48000, aceptadas: 12000, veces: 2 },
    desarrollo: [
      'El cliente quiere hacer 400 por segundo, que en dos minutos son 48 000. El servidor acepta 100 por segundo, 12 000.',
      'Dos veces 12 000, más 1, son 24 001, y se divide entre 48 001.',
      'Sale una de cada dos. De 400 por segundo se mandan 200, y el servidor rechaza 100.',
    ],
  },
  limites:
    'Las aceptadas no pueden ser más que las peticiones. Con pocas en la memoria la cuenta da saltos, y con un cliente que llama muy de vez en cuando no dice nada. Los dos 1 están para no dividir entre cero al empezar.',
  cita: {
    recurso: '16_lib_2016_google_sre_21_handling_overload',
    lugar: '«Client-Side Throttling»',
  },
};

export default ecuacion;
