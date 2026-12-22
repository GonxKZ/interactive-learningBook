import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-alcance-de-la-tlb',
  titulo: 'Cuánta memoria cubre una TLB',
  tex: 'A = E \\cdot P',
  seLee: 'El alcance es el número de entradas por el tamaño de página.',
  simbolos: [
    {
      id: 'E',
      tex: 'E',
      nombre: 'entradas',
      seLee: 'e',
      queEs:
        'Cuántas traducciones caben a la vez. En Zen 4 son 72 en el primer nivel de datos y 3072 en el segundo.',
      unidad: null,
      minimo: 32,
      maximo: 3072,
      paso: 8,
      inicial: 72,
      escala: 'logaritmica',
    },
    {
      id: 'P',
      tex: 'P',
      nombre: 'tamaño de página',
      seLee: 'pe',
      queEs: 'Lo que cubre una entrada. Lo corriente en x86-64 son 4 KiB, y también las hay de 2048 KiB.',
      unidad: 'KiB',
      minimo: 4,
      maximo: 2048,
      paso: 4,
      inicial: 4,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'A',
    nombre: 'alcance',
    seLee: 'a',
    unidad: 'KiB',
    queEs: 'La memoria que se puede usar sin que falte ninguna traducción.',
  },
  calcular: ({ E = 72, P = 4 }) => E * P,
  ejemplo: {
    valores: { E: 72, P: 4 },
    desarrollo: [
      'La TLB de datos de primer nivel de Zen 4 tiene 72 entradas.',
      'Cada una traduce una página de 4 KiB.',
      '72 × 4 KiB = 288 KiB.',
    ],
  },
  limites:
    'Supone que todas las entradas son para este programa y que son del mismo tamaño de página. Tampoco cuenta el truco de Zen 4, que a veces junta en una sola entrada cuatro páginas seguidas cuyos marcos también van seguidos.',
  cita: { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.7' },
};

export default ecuacion;
