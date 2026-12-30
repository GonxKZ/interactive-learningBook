import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lecturas-de-la-atencion',
  titulo: 'Lo que lee una atención fusionada',
  tex: 'L = \\dfrac{N}{B} \\cdot \\dfrac{2\\,N\\,d \\cdot 2}{2^{30}}',
  seLee:
    'Las posiciones se reparten en grupos de consultas, y cada grupo lee todas las claves y todos los valores. Son dos matrices de N por d, con dos bytes por número.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'Posiciones',
      seLee: 'ene',
      queEs: 'Cuántas consultas hay, y también cuántas claves y cuántos valores.',
      unidad: null,
      minimo: 1024,
      maximo: 131072,
      paso: 1024,
      inicial: 32768,
      escala: 'logaritmica',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'Consultas en cada grupo',
      seLee: 'be',
      queEs: 'Las que un bloque de hilos resuelve a la vez, mientras pasan por delante las claves.',
      unidad: null,
      minimo: 16,
      maximo: 512,
      paso: 16,
      inicial: 64,
      escala: 'logaritmica',
    },
    {
      id: 'd',
      tex: 'd',
      nombre: 'Tamaño de cada vector',
      seLee: 'de',
      queEs: 'Los números que tienen una consulta, una clave o un valor.',
      unidad: null,
      minimo: 32,
      maximo: 256,
      paso: 32,
      inicial: 64,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'L',
    nombre: 'Lecturas',
    seLee: 'ele',
    unidad: 'GiB',
    queEs: 'Los bytes de claves y de valores que piden entre todos los bloques.',
  },
  calcular: ({ N = 32768, B = 64, d = 64 }) => ((N / B) * 4 * N * d) / 2 ** 30,
  ejemplo: {
    valores: { N: 32768, B: 64, d: 64 },
    desarrollo: ['32 768 / 64 grupos · 8 MiB', '512 · 8 MiB', '4 GiB'],
  },
  limites:
    'Cuenta lo que piden los bloques, y no de dónde llega. Si las claves y los valores caben en la L2, casi nada de esto sale de la memoria de la tarjeta. Los números son de 16 bits.',
  cita: { recurso: '17-2022-dao-flashattention', lugar: 'pág. 6' },
};

export default ecuacion;
