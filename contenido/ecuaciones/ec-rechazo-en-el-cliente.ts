import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-rechazo-en-el-cliente',
  titulo: 'La moneda que tira el cliente',
  tex: 'r = \\max\\left(0,\\ \\frac{P - K A}{P + 1}\\right)',
  seLee:
    'La probabilidad de no mandar una petición es la parte de las que se quisieron hacer que pasa de K veces las aceptadas, y nunca menos de cero.',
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
    tex: 'r',
    nombre: 'la probabilidad de no mandarla',
    seLee: 'erre',
    unidad: null,
    queEs: 'Con 0 se mandan todas. Con 0,5, una de cada dos.',
    escala: 'lineal',
  },
  calcular: ({ peticiones = 1, aceptadas = 1, veces = 2 }) =>
    Math.max(0, (peticiones - veces * aceptadas) / (peticiones + 1)),
  ejemplo: {
    valores: { peticiones: 48000, aceptadas: 12000, veces: 2 },
    desarrollo: [
      'El cliente quiere hacer 400 por segundo, que en dos minutos son 48 000. El servidor acepta 100 por segundo, 12 000.',
      '48 000 menos dos veces 12 000 son 24 000, y se divide entre 48 001.',
      'Sale una de cada dos. De 400 por segundo se mandan 200, y el servidor rechaza 100.',
    ],
  },
  limites:
    'Las aceptadas no pueden ser más que las peticiones. Con pocas en la memoria la cuenta da saltos, y con un cliente que llama muy de vez en cuando no dice nada. El 1 de abajo está para no dividir entre cero al empezar.',
  cita: {
    recurso: '16_lib_2016_google_sre_21_handling_overload',
    lugar: '«Client-Side Throttling»',
  },
};

export default ecuacion;
