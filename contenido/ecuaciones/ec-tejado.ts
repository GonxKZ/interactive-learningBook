import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tejado',
  titulo: 'Lo más que puede rendir un bucle',
  tex: 'R = \\min(P, \\; B \\cdot I)',
  seLee: 'El rendimiento es, como mucho, el menor de dos: pe, o be por i.',
  simbolos: [
    {
      id: 'pico',
      tex: 'P',
      nombre: 'pico de cálculo',
      seLee: 'pe',
      queEs: 'Las operaciones que hace el núcleo en un ciclo cuando nada le hace esperar.',
      unidad: 'operaciones por ciclo',
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 32,
      escala: 'logaritmica',
    },
    {
      id: 'ancho',
      tex: 'B',
      nombre: 'ancho de banda',
      seLee: 'be',
      queEs: 'Los bytes que llegan de la memoria en un ciclo.',
      unidad: 'bytes por ciclo',
      minimo: 1,
      maximo: 64,
      paso: 0.1,
      inicial: 13.7,
      escala: 'logaritmica',
    },
    {
      id: 'intensidad',
      tex: 'I',
      nombre: 'intensidad',
      seLee: 'i',
      queEs: 'Las operaciones que hace el programa con cada byte que llega.',
      unidad: 'operaciones por byte',
      minimo: 0.05,
      maximo: 32,
      paso: 0.05,
      inicial: 1,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'R',
    nombre: 'rendimiento',
    seLee: 'erre',
    unidad: 'operaciones por ciclo',
    queEs: 'Lo que hará el bucle, como mucho.',
    escala: 'logaritmica',
  },
  calcular: ({ pico = 1, ancho = 1, intensidad = 1 }) => Math.min(pico, ancho * intensidad),
  ejemplo: {
    valores: { pico: 32, ancho: 13.7, intensidad: 0.25 },
    desarrollo: [
      'El producto escalar hace dos operaciones con cada 8 bytes, y 2 / 8 = 0,25.',
      '13,7 · 0,25 = 3,425',
      'El menor de 32 y 3,425 es 3,425.',
      'Hará 3,4 operaciones por ciclo como mucho, aunque el núcleo pueda con 32.',
    ],
  },
  limites:
    'Es un máximo. Supone que el cálculo y las lecturas van a la vez sin estorbarse, y que la memoria entrega todo lo que puede, cosa que solo hace si se le piden muchos datos seguidos.',
  cita: { recurso: 'williams-waterman-patterson-2008-roofline', lugar: '§3, p. 4 del PDF' },
};

export default ecuacion;
