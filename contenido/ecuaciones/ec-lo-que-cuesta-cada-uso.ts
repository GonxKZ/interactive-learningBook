import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-cuesta-cada-uso',
  titulo: 'Lo que cuesta cada transformada, con su parte del plan',
  tex: 'T = U + \\dfrac{P}{n}',
  seLee:
    'Lo que tarda una ejecución más lo que le toca del plan, repartido entre todas las que se hacen con él.',
  simbolos: [
    {
      id: 'U',
      tex: 'U',
      nombre: 'Una ejecución',
      seLee: 'u',
      queEs: 'Lo que tarda la transformada cuando el plan ya está hecho.',
      unidad: 'ms',
      minimo: 0.1,
      maximo: 30,
      paso: 0.1,
      inicial: 2.3,
      escala: 'logaritmica',
    },
    {
      id: 'P',
      tex: 'P',
      nombre: 'El plan',
      seLee: 'pe',
      queEs: 'Lo que tarda en prepararse, una sola vez.',
      unidad: 'ms',
      minimo: 1,
      maximo: 400,
      paso: 1,
      inicial: 194,
      escala: 'logaritmica',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'Ejecuciones con ese plan',
      seLee: 'ene',
      queEs: 'Cuántas transformadas se hacen antes de destruirlo.',
      unidad: null,
      minimo: 1,
      maximo: 10000,
      paso: 1,
      inicial: 100,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'Lo que sale por transformada',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'El tiempo total entre el número de transformadas.',
  },
  calcular: ({ U = 2.3, P = 194, n = 100 }) => U + P / n,
  ejemplo: {
    valores: { U: 2.3, P: 194, n: 100 },
    desarrollo: ['2,3 + 194 / 100', '2,3 + 1,94', '4,24 ms'],
  },
  limites:
    'Los tiempos son los de una transformada de 16 777 216 números reales en este portátil, con los datos ya en la GPU. Si hay que copiarlos, la copia va dentro de U, porque se repite cada vez.',
  cita: { recurso: '17-2026-nvidia-cufft-13-5', lugar: 'cap. 2 y §2.2.2' },
};

export default ecuacion;
