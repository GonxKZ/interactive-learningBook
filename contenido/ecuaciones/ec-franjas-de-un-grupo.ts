import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-franjas-de-un-grupo',
  titulo: 'Lo que comparten los bloques que corren a la vez',
  tex: 'F = \\left(G + \\dfrac{V}{G}\\right) \\cdot \\dfrac{128 \\cdot n \\cdot 2}{2^{20}}',
  seLee:
    'Los bloques que corren a la vez ocupan tantas filas de teselas como el grupo, y las columnas que salen de repartirlos. Cada fila necesita una franja de A y cada columna una de B, y todas miden lo mismo.',
  simbolos: [
    {
      id: 'G',
      tex: 'G',
      nombre: 'Filas del grupo',
      seLee: 'ge',
      queEs: 'Cuántas filas de teselas se hacen a la vez antes de pasar a las siguientes.',
      unidad: null,
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 8,
      escala: 'logaritmica',
    },
    {
      id: 'V',
      tex: 'V',
      nombre: 'Bloques a la vez',
      seLee: 'uve',
      queEs: 'Los que caben en la GPU. Aquí son dos en cada uno de los 36 SM.',
      unidad: null,
      minimo: 36,
      maximo: 576,
      paso: 36,
      inicial: 72,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'Lado de las matrices',
      seLee: 'ene',
      queEs: 'Filas y columnas de A, de B y de C.',
      unidad: null,
      minimo: 1024,
      maximo: 16384,
      paso: 1024,
      inicial: 8192,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'F',
    nombre: 'Franjas en uso',
    seLee: 'efe',
    unidad: 'MiB',
    queEs: 'Lo que ocupan las franjas de A y de B que necesitan entre todos esos bloques.',
  },
  calcular: ({ G = 8, V = 72, n = 8192 }) => ((G + V / G) * 128 * n * 2) / 2 ** 20,
  ejemplo: {
    valores: { G: 8, V: 72, n: 8192 },
    desarrollo: ['(8 + 72 / 8) · 2 MiB', '17 · 2 MiB', '34 MiB'],
  },
  limites:
    'Supone que los bloques llenan el rectángulo. Si el grupo es de una fila y no caben todos en ella, siguen en la de abajo, y sale alguna franja menos de lo que dice la fórmula. Los números son de 16 bits.',
  cita: { recurso: '17-2026-openai-triton-matmul-tutorial', lugar: '«L2 Cache Optimizations»' },
};

export default ecuacion;
