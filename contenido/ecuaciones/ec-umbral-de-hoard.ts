import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-umbral-de-hoard',
  titulo: 'Cuándo devuelve Hoard un superbloque',
  tex: 'u_{\\min} = \\min\\bigl(a - K \\cdot S,\\ (1 - f) \\cdot a\\bigr)',
  seLee:
    'Lo mínimo que tiene que haber en uso es la menor de dos cantidades: a menos ka por ese, o uno menos efe por a.',
  simbolos: [
    {
      id: 'a',
      tex: 'a',
      nombre: 'memoria del montón',
      seLee: 'a',
      queEs: 'Lo que suman los superbloques del montón, usados y sin usar.',
      unidad: 'KiB',
      minimo: 8,
      maximo: 512,
      paso: 8,
      inicial: 64,
      escala: 'lineal',
    },
    {
      id: 'k',
      tex: 'K',
      nombre: 'superbloques de margen',
      seLee: 'ka',
      queEs: 'Cuántos superbloques sin usar se consienten siempre, por pequeño que sea el montón.',
      unidad: null,
      minimo: 0,
      maximo: 8,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 's',
      tex: 'S',
      nombre: 'tamaño del superbloque',
      seLee: 'ese',
      queEs: 'Lo que mide cada superbloque. En el artículo, 8 KiB.',
      unidad: 'KiB',
      minimo: 4,
      maximo: 64,
      paso: 4,
      inicial: 8,
      escala: 'lineal',
    },
    {
      id: 'f',
      tex: 'f',
      nombre: 'fracción vacía',
      seLee: 'efe',
      queEs: 'Qué parte del montón puede estar sin usar. En el artículo, un cuarto.',
      unidad: null,
      minimo: 0,
      maximo: 0.9,
      paso: 0.05,
      inicial: 0.25,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'u_{\\min}',
    nombre: 'lo mínimo en uso',
    seLee: 'u mínima',
    unidad: 'KiB',
    queEs:
      'Si después de un `free` hay menos que esto en uso, el montón manda un superbloque al global. Con 0 no manda nunca ninguno.',
  },
  calcular: ({ a = 0, k = 0, s = 0, f = 0 }) => Math.max(0, Math.min(a - k * s, (1 - f) * a)),
  ejemplo: {
    valores: { a: 64, k: 4, s: 8, f: 0.25 },
    desarrollo: [
      'a − K · S = 64 − 4 · 8 = 32',
      '(1 − f) · a = 0,75 · 64 = 48',
      'La menor de las dos es 32',
      'El montón suelta un superbloque cuando quedan menos de 32 KiB en uso',
    ],
  },
  limites:
    'La cuenta se hace al liberar. Vale para un montón con trozos iguales. Los bloques grandes, de más de medio superbloque, Hoard los pide directamente al sistema y no entran aquí.',
  cita: { recurso: '04-paper-2000-berger-hoard-2000', lugar: '§3 y §5' },
};

export default ecuacion;
