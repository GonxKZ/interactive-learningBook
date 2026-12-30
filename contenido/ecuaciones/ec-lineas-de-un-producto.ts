import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lineas-de-un-producto',
  titulo: 'Las líneas que cuesta un producto con las mejores teselas',
  tex: 'Q = \\frac{3 n^3}{B \\sqrt{M}}',
  seLee:
    'Las líneas son tres veces el cubo del lado de las matrices, partido por los números de una línea y por la raíz de los que caben en la caché.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'lado de las matrices',
      seLee: 'ene',
      queEs: 'Las filas, que son las mismas que las columnas. Al doblarlo se trae ocho veces más.',
      unidad: null,
      minimo: 64,
      maximo: 16384,
      paso: 8,
      inicial: 4096,
      escala: 'logaritmica',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'números en una línea',
      seLee: 'be',
      queEs: 'En 64 bytes caben ocho `double` o dieciséis `float`.',
      unidad: null,
      minimo: 1,
      maximo: 32,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
    {
      id: 'M',
      tex: 'M',
      nombre: 'números que caben en la caché',
      seLee: 'eme',
      queEs:
        'En una L1 de 32 KiB caben 4096 `double`, y en una L2 de 1 MiB, 131\u202f072. Con cuatro veces más sitio se trae la mitad.',
      unidad: null,
      minimo: 256,
      maximo: 4194304,
      paso: 1,
      inicial: 4096,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'Q',
    nombre: 'líneas',
    seLee: 'cu',
    unidad: ['línea', 'líneas'],
    queEs: 'Las líneas que hay que traer para multiplicar las dos matrices, con teselas de lado √M.',
    escala: 'logaritmica',
  },
  calcular: ({ n = 4096, B = 8, M = 4096 }) => (3 * n ** 3) / (B * Math.sqrt(M)),
  ejemplo: {
    valores: { n: 240, B: 8, M: 1024 },
    desarrollo: [
      '240³ son 13\u202f824\u202f000 multiplicaciones, y por tres, 41\u202f472\u202f000.',
      'La raíz de 1024 es 32, y ocho por 32 son 256.',
      '41\u202f472\u202f000 / 256 = 162\u202f000 líneas.',
    ],
  },
  limites:
    'Es una cuenta con la tesela más grande que podría caber. En un programa hace falta sitio para algo más, la tesela es menor y se trae un tercio más o por ahí. No cuenta los conflictos. Y si las tres matrices caben enteras en la caché, basta con traerlas una vez.',
  cita: { recurso: 'mit-6172-2018-lec14', lugar: 'p. 24' },
};

export default ecuacion;
