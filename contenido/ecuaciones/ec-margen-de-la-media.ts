import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-margen-de-la-media',
  titulo: 'Lo que se puede equivocar la media',
  tex: 'm = \\frac{2 s}{\\sqrt{n}}',
  seLee: 'El margen es dos veces la desviación, partido por la raíz del número de medidas.',
  simbolos: [
    {
      id: 's',
      tex: 's',
      nombre: 'desviación',
      seLee: 'ese',
      queEs: 'Lo que se suelen apartar de la media las medidas, en tanto por ciento de ella.',
      unidad: ['%', '%'],
      minimo: 0.1,
      maximo: 30,
      paso: 0.1,
      inicial: 5,
      escala: 'logaritmica',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'medidas',
      seLee: 'ene',
      queEs: 'Con cuatro veces más, el margen se queda en la mitad.',
      unidad: null,
      minimo: 30,
      maximo: 100000,
      paso: 1,
      inicial: 30,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'm',
    nombre: 'margen',
    seLee: 'eme',
    unidad: ['%', '%'],
    queEs: 'El intervalo va de la media menos el margen a la media más el margen.',
    escala: 'logaritmica',
  },
  calcular: ({ s = 5, n = 30 }) => (2 * s) / Math.sqrt(n),
  ejemplo: {
    valores: { s: 5, n: 400 },
    desarrollo: ['2 · 5 % / √400', '10 % / 20', '0,5 %'],
  },
  limites:
    'El 2 es un redondeo. La tabla de Student da 2,045 para 30 medidas y 1,960 para infinitas, y con menos de 30 sube deprisa. Hace falta que las medidas sean independientes y que entre ellas estén, en su proporción, también las raras.',
  cita: { recurso: 'georges-2007-statistical-eval', lugar: '§3.2, p. 6' },
};

export default ecuacion;
