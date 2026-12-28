import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-hasta-cuando-esperar',
  titulo: 'Hasta cuándo se espera un mensaje con k firmas',
  tex: 'W = k\\,(\\mu + \\tau)',
  seLee:
    'Lo que se espera desde que empieza el comandante es, por cada firma, lo que tarda como mucho un mensaje y lo que se separan como mucho dos relojes.',
  simbolos: [
    {
      id: 'k',
      tex: 'k',
      nombre: 'las firmas que trae',
      seLee: 'ka',
      queEs: 'Una por cada general por el que ha pasado, con el comandante.',
      unidad: ['firma', 'firmas'],
      minimo: 1,
      maximo: 10,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'mu',
      tex: '\\mu',
      nombre: 'lo que tarda un mensaje como mucho',
      seLee: 'mu',
      queEs: 'Desde que se puede empezar a escribir hasta que llega.',
      unidad: ['milisegundo', 'milisegundos'],
      minimo: 0.1,
      maximo: 1000,
      paso: 0.1,
      inicial: 5,
      escala: 'logaritmica',
    },
    {
      id: 'tau',
      tex: '\\tau',
      nombre: 'lo que se separan los relojes como mucho',
      seLee: 'tau',
      queEs: 'La mayor diferencia que puede haber entre los de dos máquinas que van bien.',
      unidad: ['milisegundo', 'milisegundos'],
      minimo: 0.1,
      maximo: 1000,
      paso: 0.1,
      inicial: 2,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'W',
    nombre: 'lo que se espera',
    seLee: 'uve doble',
    unidad: ['milisegundo', 'milisegundos'],
    queEs: 'Se cuenta en el reloj de quien espera, a partir de la hora acordada para empezar.',
    escala: 'logaritmica',
  },
  calcular: ({ k = 1, mu = 0, tau = 0 }) => k * (mu + tau),
  ejemplo: {
    valores: { k: 2, mu: 5, tau: 2 },
    desarrollo: [
      'Un mensaje tarda 5 milisegundos como mucho y los relojes se separan 2. Son 7 por cada firma.',
      'Con dos firmas son 14. Lo que llegue después lo ha mandado alguien que falla.',
    ],
  },
  limites:
    'Solo vale si de verdad hay un plazo máximo y los relojes se mantienen a la par. En una red corriente no hay ninguna de las dos cosas aseguradas.',
  cita: {
    recurso: '16_pap_1982_lamport_shostak_pease_byzantine_generals_problem',
    lugar: '§6, p. 18',
  },
};

export default ecuacion;
