import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-de-mover-datos',
  titulo: 'Lo que tarda en viajar un paso',
  tex: 't = \\frac{N \\cdot b}{A}',
  seLee:
    'El tiempo es el número de partículas por los bytes que mueve cada una, partido por el ancho de banda.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'las partículas, en millones',
      seLee: 'ene',
      queEs: 'Cuántos elementos trata el bucle en cada paso, en millones.',
      unidad: 'millones',
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 4,
      escala: 'logaritmica',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'bytes por partícula',
      seLee: 'be',
      queEs:
        'Lo que viaja por cada una, contando la ida y la vuelta. Son 128 con la `struct` entera, 32 con los campos calientes y 24 en columnas.',
      unidad: ['byte', 'bytes'],
      minimo: 1,
      maximo: 256,
      paso: 1,
      inicial: 128,
      escala: 'lineal',
    },
    {
      id: 'A',
      tex: 'A',
      nombre: 'ancho de banda',
      seLee: 'a',
      queEs:
        'Lo que la memoria da de sí. Un hilo de este portátil llegó a 33,73 GB por segundo leyendo seguido.',
      unidad: 'GB/s',
      minimo: 1,
      maximo: 500,
      paso: 0.01,
      inicial: 33.73,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Lo que tardan los datos en ir y volver una vez.',
    escala: 'logaritmica',
  },
  // Millones de partículas por sus bytes son megabytes, y 1 GB/s es 1 MB por milisegundo.
  calcular: ({ N = 4, b = 128, A = 33.73 }) => (N * b) / A,
  ejemplo: {
    valores: { N: 4, b: 24, A: 32 },
    desarrollo: [
      'Cuatro millones de partículas por 24 bytes son 96 millones de bytes.',
      'La memoria da 32 000 millones por segundo, que son 32 millones en cada milisegundo.',
      '96 / 32 = 3 ms.',
    ],
  },
  limites:
    'Supone que el bucle espera siempre a la memoria y que los datos vienen seguidos. Si caben en la caché, o si el bucle calcula mucho con cada byte, no manda la memoria. Con líneas sueltas, el ancho de banda que se consigue es mucho menor.',
  cita: { recurso: 'williams-waterman-patterson-2008-roofline', lugar: 'p. 4' },
};

export default ecuacion;
