import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

/** 2³² + 0x24924925. */
const M = 4_908_534_053n;

const ecuacion: Ecuacion = {
  id: 'ec-entre-siete',
  titulo: 'Dividir entre siete con una multiplicación',
  tex: 'c = \\left\\lfloor \\frac{x \\cdot 4\\,908\\,534\\,053}{2^{35}} \\right\\rfloor',
  seLee:
    'El cociente es equis por la constante, partido por dos elevado a treinta y cinco, quitando los decimales.',
  simbolos: [
    {
      id: 'x',
      tex: 'x',
      nombre: 'número',
      seLee: 'equis',
      queEs: 'El número que se quiere dividir entre 7.',
      unidad: null,
      minimo: 0,
      maximo: 4_294_967_295,
      paso: 1,
      inicial: 1000,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'c',
    nombre: 'cociente',
    seLee: 'ce',
    unidad: null,
    queEs: 'Lo mismo que `x / 7` con enteros sin signo.',
  },
  calcular: ({ x = 1000 }) => Number((BigInt(Math.round(x)) * M) >> 35n),
  ejemplo: {
    valores: { x: 1000 },
    desarrollo: [
      '1000 × 4 908 534 053 = 4 908 534 053 000',
      '4 908 534 053 000 / 34 359 738 368 = 142,857…',
      'sin los decimales, 142',
    ],
  },
  limites:
    'Vale para los números de 32 bits. Con números mayores el error crece y en algún momento llega al entero siguiente. Para dividir entre otro número hacen falta otra constante y otro desplazamiento.',
  cita: { recurso: 'agner-2026-optimizing-cpp', lugar: '§15.5, pág. 153' },
};

export default ecuacion;
