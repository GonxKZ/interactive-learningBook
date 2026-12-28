import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-memoria-de-un-csr',
  titulo: 'Lo que ocupan los dos arrays',
  tex: 'M = b\\,(n + 1) + b\\,m',
  seLee: 'La memoria es be por ene más uno, más be por eme.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'vértices',
      seLee: 'ene',
      queEs: 'Hay uno más en el array, para saber dónde acaban los del último.',
      unidad: null,
      minimo: 1,
      maximo: 1000000000,
      paso: 1,
      inicial: 4194304,
      escala: 'logaritmica',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'aristas',
      seLee: 'eme',
      queEs: 'Una unión que vale en los dos sentidos son dos.',
      unidad: null,
      minimo: 1,
      maximo: 10000000000,
      paso: 1,
      inicial: 16777216,
      escala: 'logaritmica',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'bytes',
      seLee: 'be',
      queEs: 'Lo que ocupa cada número. Con 4 se llega a cuatro mil millones de aristas.',
      unidad: 'B',
      minimo: 4,
      maximo: 8,
      paso: 4,
      inicial: 4,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'memoria',
    seLee: 'eme mayúscula',
    unidad: 'B',
    queEs: 'Los dos arrays juntos.',
  },
  calcular: ({ n = 4194304, m = 16777216, b = 4 }) => b * (n + 1) + b * m,
  ejemplo: {
    valores: {
      n: 4194304,
      m: 16777216,
      b: 4,
    },
    desarrollo: ['4 · 4 194 305 + 4 · 16 777 216', '83 886 084'],
  },
  limites: 'Los pesos de las aristas irían en otro array igual de largo que el de los vecinos.',
  cita: {
    recurso: 'mit-6172-2018-lec22',
    lugar: 'p. 15 y 16',
  },
};

export default ecuacion;
