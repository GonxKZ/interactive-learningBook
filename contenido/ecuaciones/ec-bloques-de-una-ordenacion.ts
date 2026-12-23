import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-bloques-de-una-ordenacion',
  titulo: 'Los bloques que van y vienen del disco',
  tex: 'E = \\frac{2n}{B}\\left(1 + \\lceil \\log_k \\tfrac{n}{M} \\rceil\\right)',
  seLee:
    'Los bloques son dos ene partido por be, por uno más el logaritmo en base ka de ene partido por eme, redondeado hacia arriba.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'datos',
      seLee: 'ene',
      queEs: 'Lo que ocupa el archivo.',
      unidad: 'MiB',
      minimo: 1,
      maximo: 1048576,
      paso: 1,
      inicial: 256,
      escala: 'logaritmica',
    },
    {
      id: 'M',
      tex: 'M',
      nombre: 'memoria',
      seLee: 'eme',
      queEs: 'La que se puede usar para ordenar cada tramo.',
      unidad: 'MiB',
      minimo: 1,
      maximo: 65536,
      paso: 1,
      inicial: 8,
      escala: 'logaritmica',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'bloque',
      seLee: 'be',
      queEs: 'Lo que se lee o se escribe de una vez.',
      unidad: 'MiB',
      minimo: 0.125,
      maximo: 16,
      paso: 0.125,
      inicial: 0.125,
      escala: 'lineal',
    },
    {
      id: 'k',
      tex: 'k',
      nombre: 'tramos por mezcla',
      seLee: 'ka',
      queEs: 'Tiene que caber en memoria un bloque de cada uno, y otro para la salida.',
      unidad: null,
      minimo: 2,
      maximo: 1024,
      paso: 1,
      inicial: 32,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'E',
    nombre: 'bloques',
    seLee: 'e',
    unidad: null,
    queEs: 'Los que se leen y los que se escriben, juntos.',
  },
  calcular: ({ n = 256, M = 8, B = 0.125, k = 32 }) => {
    let mezclas = 0;
    for (let tramo = M; tramo < n; tramo *= k) mezclas += 1;
    return ((2 * n) / B) * (1 + mezclas);
  },
  ejemplo: {
    valores: {
      n: 256,
      M: 8,
      B: 0.125,
      k: 32,
    },
    desarrollo: ['2 · 256 / 0,125 · (1 + ⌈log₃₂ 32⌉)', '4096 · (1 + 1)', '8192'],
  },
  limites: 'No cuenta si los bloques están seguidos, y en un disco de platos eso cambia mucho el tiempo.',
  cita: {
    recurso: 'mehlhorn-sanders-2007-toolbox',
    lugar: 'p. 120',
  },
};

export default ecuacion;
