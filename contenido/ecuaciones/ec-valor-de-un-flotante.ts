import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-valor-de-un-flotante',
  titulo: 'Lo que vale un float normal',
  tex: 'v = (-1)^{s} \\times \\left(1 + \\frac{f}{2^{23}}\\right) \\times 2^{\\,E - 127}',
  seLee:
    'El valor es más o menos, según el signo, uno más la fracción partida por dos elevado a veintitrés, todo ello por dos elevado al exponente guardado menos ciento veintisiete.',
  simbolos: [
    {
      id: 's',
      tex: 's',
      nombre: 'signo',
      seLee: 'ese',
      queEs: 'El primer bit. Con 0 el número es positivo y con 1, negativo.',
      unidad: null,
      minimo: 0,
      maximo: 1,
      paso: 1,
      inicial: 0,
      escala: 'lineal',
    },
    {
      id: 'e',
      tex: 'E',
      nombre: 'exponente guardado',
      seLee: 'e mayúscula',
      queEs:
        'Los ocho bits del exponente, leídos como un entero sin signo. Para un número normal van del 1 al 254.',
      unidad: null,
      minimo: 1,
      maximo: 254,
      paso: 1,
      inicial: 129,
      escala: 'lineal',
    },
    {
      id: 'f',
      tex: 'f',
      nombre: 'fracción',
      seLee: 'efe',
      queEs:
        'Los 23 bits de la fracción, leídos como un entero sin signo. Llega hasta 8 388 607. El mando avanza de dieciseisavo en dieciseisavo de ventana.',
      unidad: null,
      minimo: 0,
      maximo: 7864320,
      paso: 524288,
      inicial: 5242880,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'v',
    nombre: 'valor',
    seLee: 'uve',
    unidad: null,
    queEs: 'El número que representan los 32 bits.',
    escala: 'logaritmica',
  },
  calcular: ({ s = 0, e = 0, f = 0 }) => (s === 1 ? -1 : 1) * (1 + f / 8388608) * 2 ** (e - 127),
  ejemplo: {
    valores: { s: 0, e: 129, f: 5242880 },
    desarrollo: [
      'f / 2²³ = 5 242 880 / 8 388 608 = 0,625',
      '1 + 0,625 = 1,625',
      'E − 127 = 129 − 127 = 2',
      '1,625 × 2² = 6,5',
    ],
  },
  limites:
    'Vale para los números normales de un `float`, con el exponente guardado entre 1 y 254. Con un 0 en ese campo, el 1 que se suma pasa a ser un 0 y el exponente es −126, que son el cero y los subnormales. Con un 255 no hay un número, sino un infinito o un `NaN`. En un `double` el 23 es un 52 y el 127, un 1023.',
  cita: { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 2 y 3' },
};

export default ecuacion;
