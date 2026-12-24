import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-letras-por-sitio',
  titulo: 'Cuántas letras mira la búsqueda ingenua en cada sitio',
  tex: 'c = \\frac{1 - \\left(\\frac{1}{A}\\right)^{m}}{1 - \\frac{1}{A}}',
  seLee:
    'La primera letra se mira siempre. La segunda, si la primera casa, que ocurre una de cada A veces. La tercera, una de cada A por A. Es la suma de todo eso hasta la letra m.',
  simbolos: [
    {
      id: 'alfabeto',
      tex: 'A',
      nombre: 'las letras distintas',
      seLee: 'a',
      queEs: 'Cuántas letras hay para elegir. En el texto salen todas por igual y sin ningún orden.',
      unidad: 'letras',
      minimo: 2,
      maximo: 256,
      paso: 1,
      inicial: 26,
      escala: 'logaritmica',
    },
    {
      id: 'patron',
      tex: 'm',
      nombre: 'lo que mide el patrón',
      seLee: 'eme',
      queEs: 'Las letras que tiene lo que se busca.',
      unidad: 'letras',
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 16,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'c',
    nombre: 'las letras que se miran',
    seLee: 'ce',
    unidad: 'letras por sitio',
    queEs: 'La media de comparaciones antes de pasar al sitio siguiente.',
  },
  calcular: ({ alfabeto = 26, patron = 16 }) => (1 - (1 / alfabeto) ** patron) / (1 - 1 / alfabeto),
  ejemplo: {
    valores: { alfabeto: 26, patron: 16 },
    desarrollo: [
      '1 dividido entre 26 es 0,0385.',
      'Multiplicado por sí mismo 16 veces no llega a nada, y arriba queda un 1.',
      '1 dividido entre 1 − 0,0385 es 1,04.',
    ],
  },
  limites:
    'En un idioma unas letras salen mucho más que otras. Si el patrón empieza por una de las corrientes, la segunda se mira más veces.',
  cita: { recurso: 'laaksonen-2018-cph', lugar: 'p. 253' },
};

export default ecuacion;
