import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-error-de-hyperloglog',
  titulo: 'Lo que se equivoca según los registros que tenga',
  tex: '\\sigma = \\frac{104}{\\sqrt{m}}',
  seLee: 'El error típico, en tanto por ciento, es 104 entre la raíz cuadrada de los registros.',
  simbolos: [
    {
      id: 'registros',
      tex: 'm',
      nombre: 'los registros',
      seLee: 'eme',
      queEs: 'Cuántos registros hay. Son una potencia de dos, y en cada uno caben cinco o seis bits.',
      unidad: 'registros',
      minimo: 16,
      maximo: 65536,
      paso: 16,
      inicial: 2048,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: '\\sigma',
    nombre: 'el error típico',
    seLee: 'sigma',
    unidad: '%',
    queEs: 'Dos de cada tres veces, la estimación se aparta de la cuenta buena menos que esto.',
  },
  calcular: ({ registros = 2048 }) => 104 / Math.sqrt(registros),
  ejemplo: {
    valores: { registros: 2048 },
    desarrollo: [
      'La raíz de 2048 es 45,25.',
      '104 entre 45,25 son 2,3.',
      'Con el doble de precisión, 1,15 %, harían falta cuatro veces más registros, 8192.',
    ],
  },
  limites:
    'Es el error de una estimación cualquiera, y una de cada veinte se aparta más del doble. No sirve para la resta de dos.',
  cita: { recurso: 'flajolet-2007-hyperloglog', lugar: 'pp. 1 y 15' },
};

export default ecuacion;
