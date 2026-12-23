import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tarda-en-notarse',
  titulo: 'Lo que se tarda en notar que una máquina se ha caído',
  tex: 'D = \\frac{T}{1 - e^{-q}}',
  seLee:
    'Lo que se tarda de media es el periodo dividido entre la probabilidad de que en un periodo alguien pregunte a la caída.',
  simbolos: [
    {
      id: 'T',
      tex: 'T',
      nombre: 'el periodo',
      seLee: 'te',
      queEs: 'Cada cuánto pregunta cada máquina a otra.',
      unidad: ['segundo', 'segundos'],
      minimo: 0.1,
      maximo: 60,
      paso: 0.1,
      inicial: 1,
      escala: 'logaritmica',
    },
    {
      id: 'q',
      tex: 'q',
      nombre: 'la parte del grupo que funciona',
      seLee: 'cu',
      queEs: 'De 0 a 1. Con una sola caída en un grupo grande es casi 1.',
      unidad: null,
      minimo: 0.1,
      maximo: 1,
      paso: 0.01,
      inicial: 1,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'D',
    nombre: 'lo que se tarda en notar',
    seLee: 'de',
    unidad: ['segundo', 'segundos'],
    queEs: 'Hasta que alguna de las que funcionan le pregunta y no recibe respuesta.',
    escala: 'logaritmica',
  },
  calcular: ({ T = 1, q = 1 }) => T / (1 - Math.exp(-q)),
  ejemplo: {
    valores: { T: 2, q: 0.5 },
    desarrollo: [
      'Media red se ha quedado sin luz, así que solo pregunta la mitad.',
      'En un periodo, la probabilidad de que nadie pregunte a una caída es e^(−0,5), que es 0,61.',
      'La de que alguien lo haga es 0,39, y 2 segundos entre 0,39 son 5,1.',
    ],
  },
  limites:
    'Es una media, y para grupos de más de unas decenas. El número de máquinas no aparece porque, si son más, también son más las que preguntan.',
  cita: {
    recurso: '16_pap_2002_das_gupta_motivala_swim_group_membership_dsn',
    lugar: '§3.1, p. 4',
  },
};

export default ecuacion;
