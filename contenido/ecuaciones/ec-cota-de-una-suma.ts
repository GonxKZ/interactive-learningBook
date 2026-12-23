import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-cota-de-una-suma',
  titulo: 'Lo que se puede equivocar una suma',
  tex: 'E = \\frac{(n - 1)\\,u}{1 - (n - 1)\\,u} \\cdot S, \\qquad u = 2^{-p}',
  seLee:
    'El error no pasa de ene menos uno por u, partido por uno menos ene menos uno por u, todo ello por la suma de los valores absolutos. La u es dos elevado a menos pe.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'sumandos',
      seLee: 'ene',
      queEs: 'Cuántos números se suman, uno detrás de otro.',
      unidad: null,
      minimo: 2,
      maximo: 2000,
      paso: 1,
      inicial: 25,
      escala: 'logaritmica',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'precisión',
      seLee: 'pe',
      queEs:
        'Cuántas cifras binarias tiene el significando. Son 11 en binary16, 24 en un `float` y 53 en un `double`.',
      unidad: null,
      minimo: 11,
      maximo: 53,
      paso: 1,
      inicial: 24,
      escala: 'lineal',
    },
    {
      id: 's',
      tex: 'S',
      nombre: 'suma de los valores absolutos',
      seLee: 'ese',
      queEs: 'Lo que suman los números quitándoles el signo. Es mayor o igual que el resultado.',
      unidad: null,
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 100,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'E',
    nombre: 'cota del error',
    seLee: 'e',
    unidad: null,
    queEs: 'El error absoluto no puede ser mayor que esto. Casi siempre es bastante menor.',
  },
  calcular: ({ n = 2, p = 24, s = 1 }) => {
    const ku = (n - 1) * 2 ** -p;
    return (ku / (1 - ku)) * s;
  },
  ejemplo: {
    valores: { n: 25, p: 24, s: 100 },
    desarrollo: [
      'u = 2⁻²⁴ ≈ 0,0000000596',
      '(n − 1) · u = 24 · u ≈ 0,00000143',
      '1 − 0,00000143 ≈ 1, así que γ ≈ 0,00000143',
      '0,00000143 · 100 ≈ 0,000143',
    ],
  },
  limites:
    'Hace falta que (n − 1) · u sea menor que 1. Cuando se acerca, la cota crece tanto que ya no dice nada. Vale para sumar en fila, en cualquier orden, con redondeo al más cercano y sin que se desborde nada. Por parejas se cambia n − 1 por las veces que se puede partir la lista por dos.',
  cita: { recurso: 'goldberg-1991-floating-point', lugar: 'p. 238, ecuación 31' },
};

export default ecuacion;
