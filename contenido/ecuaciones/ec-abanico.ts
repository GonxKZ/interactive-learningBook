import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-abanico',
  titulo: 'Las peticiones que dan con algún servidor lento',
  tex: 'L = 100 \\left(1 - \\left(1 - \\frac{1}{c}\\right)^{n}\\right)',
  seLee:
    'Uno menos la probabilidad de que los ene servidores contesten a tiempo, que es la de uno multiplicada por sí misma ene veces. El cien la pasa a tanto por ciento.',
  simbolos: [
    {
      id: 'cada',
      tex: 'c',
      nombre: 'una de cada cuántas',
      seLee: 'ce',
      queEs: 'De cada cuántas respuestas de un servidor es lenta una.',
      unidad: 'respuestas por cada lenta',
      minimo: 10,
      maximo: 1000000,
      paso: 1,
      inicial: 100,
      escala: 'logaritmica',
    },
    {
      id: 'servidores',
      tex: 'n',
      nombre: 'servidores a los que se pregunta',
      seLee: 'ene',
      queEs: 'Hay que esperar la respuesta de todos para poder contestar.',
      unidad: ['servidor', 'servidores'],
      minimo: 1,
      maximo: 10000,
      paso: 1,
      inicial: 100,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'L',
    nombre: 'peticiones lentas',
    seLee: 'ele',
    unidad: '%',
    queEs: 'De cada cien peticiones, cuántas tienen que esperar a un servidor lento por lo menos.',
  },
  calcular: ({ cada = 100, servidores = 1 }) => 100 * (1 - Math.exp(servidores * Math.log1p(-1 / cada))),
  ejemplo: {
    valores: { cada: 100, servidores: 100 },
    desarrollo: ['1 − 1/100 = 0,99', '0,99 elevado a 100 = 0,366', '1 − 0,366 = 0,634', 'por 100, 63,4 %'],
  },
  limites:
    'Cuenta con que cada servidor es lento por su lado. Si lo son todos a la vez, porque la causa es la misma para todos, el porcentaje se queda en el de uno solo.',
  cita: {
    recurso: '16_pap_2013_dean_barroso_the_tail_at_scale_cacm',
    lugar: 'p. 3',
  },
};

export default ecuacion;
