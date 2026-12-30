import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-en-cadena',
  titulo: 'Subir, calcular y bajar por trozos',
  tex: 'T = \\dfrac{s + k + b}{n} + \\dfrac{n - 1}{n}\\,\\max(s, k, b)',
  seLee:
    'Un trozo hace el recorrido entero, y después sale otro cada vez que acaba la etapa más larga, que es la que marca el paso.',
  simbolos: [
    {
      id: 's',
      tex: 's',
      nombre: 'Subir',
      seLee: 'ese',
      queEs: 'Lo que se tarda en subir todos los datos, sin nada más en marcha.',
      unidad: 'ms',
      minimo: 0,
      maximo: 100,
      paso: 0.5,
      inicial: 20,
      escala: 'lineal',
    },
    {
      id: 'k',
      tex: 'k',
      nombre: 'Calcular',
      seLee: 'ka',
      queEs: 'Lo que tarda el kernel con todos los datos.',
      unidad: 'ms',
      minimo: 0,
      maximo: 100,
      paso: 0.5,
      inicial: 24,
      escala: 'lineal',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'Bajar',
      seLee: 'be',
      queEs: 'Lo que se tarda en traer todos los resultados.',
      unidad: 'ms',
      minimo: 0,
      maximo: 100,
      paso: 0.5,
      inicial: 20,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'Trozos',
      seLee: 'ene',
      queEs: 'En cuántas partes iguales se reparte el trabajo. Con una no se solapa nada.',
      unidad: null,
      minimo: 1,
      maximo: 256,
      paso: 1,
      inicial: 4,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'Tiempo',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Desde que empieza a subir el primer trozo hasta que ha bajado el último.',
  },
  calcular: ({ s = 20, k = 24, b = 20, n = 4 }) => (s + k + b) / n + ((n - 1) / n) * Math.max(s, k, b),
  ejemplo: {
    valores: { s: 20, k: 24, b: 20, n: 4 },
    desarrollo: ['(20 + 24 + 20) / 4 = 16 ms', '3 / 4 de 24 = 18 ms', '16 + 18 = 34 ms'],
  },
  limites:
    'Hace falta un stream por etapa, tres por lo menos, y dos motores de copia. No cuenta el coste fijo de cada trozo, que con trozos muy pequeños acaba mandando, ni que subir y bajar a la vez va algo más despacio que por separado.',
  cita: {
    recurso: '17-2012-harris-overlap-data-transfers',
    lugar: '§Overlapping Kernel Execution and Data Transfers',
  },
};

export default ecuacion;
