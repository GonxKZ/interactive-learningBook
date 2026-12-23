import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-ciclos-entre-letras',
  titulo: 'Cuántos ciclos pasan entre letra y letra',
  tex: 'C = \\dfrac{f \\cdot b}{v}',
  seLee:
    'Los ciclos entre dos letras son la frecuencia del procesador por los bits de una trama, entre los bits por segundo del puerto.',
  simbolos: [
    {
      id: 'f',
      tex: 'f',
      nombre: 'frecuencia del procesador',
      seLee: 'efe',
      queEs: 'Cuántos ciclos de reloj da el procesador en un segundo.',
      unidad: 'Hz',
      minimo: 1_000_000,
      maximo: 480_000_000,
      paso: 1_000_000,
      inicial: 24_000_000,
      escala: 'logaritmica',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'bits por letra',
      seLee: 'be',
      queEs: 'Los bits que ocupa una letra en el cable, contando el de arranque y el de parada.',
      unidad: ['bit', 'bits'],
      minimo: 7,
      maximo: 12,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
    {
      id: 'v',
      tex: 'v',
      nombre: 'velocidad del puerto',
      seLee: 'uve',
      queEs: 'Cuántos bits pasan por el cable cada segundo.',
      unidad: 'bits/s',
      minimo: 300,
      maximo: 3_000_000,
      paso: 100,
      inicial: 9600,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'ciclos por letra',
    seLee: 'ce',
    unidad: ['ciclo', 'ciclos'],
    queEs: 'Los ciclos que tiene el procesador desde que llega una letra hasta que llega la siguiente.',
  },
  calcular: ({ f = 0, b = 0, v = 1 }) => (f * b) / v,
  ejemplo: {
    valores: { f: 24_000_000, b: 10, v: 9600 },
    desarrollo: [
      'Una letra son 10 bits: uno de arranque, ocho de datos y uno de parada.',
      'A 9600 bits por segundo, tarda 10 ÷ 9600 = 0,00104 segundos, algo más de un milisegundo.',
      'En un segundo, el procesador da 24\u202f000\u202f000 ciclos.',
      '24\u202f000\u202f000 × 10 ÷ 9600 = 25\u202f000 ciclos.',
    ],
  },
  limites:
    'Supone que las letras llegan pegadas, sin pausas. Si quien envía descansa entre una y otra, hay más ciclos. Tampoco dice cuántas instrucciones caben en ellos, porque eso depende de lo que tarde la memoria en contestar.',
  cita: { recurso: 'brown-2016-discovering-stm32', lugar: 'p. 31, 72 y 80' },
};

export default ecuacion;
