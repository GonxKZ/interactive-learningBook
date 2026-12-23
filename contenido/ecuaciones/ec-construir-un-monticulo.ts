import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-construir-un-monticulo',
  titulo: 'Los intercambios de construir de abajo arriba',
  tex: 'S = 2^h - 1 - h',
  seLee: 'Los intercambios son dos elevado a hache, menos uno, menos hache.',
  simbolos: [
    {
      id: 'h',
      tex: 'h',
      nombre: 'pisos',
      seLee: 'hache',
      queEs: 'Los pisos del árbol, todos llenos. Los números que caben son dos elevado a hache, menos uno.',
      unidad: null,
      minimo: 1,
      maximo: 30,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'S',
    nombre: 'intercambios',
    seLee: 'ese',
    unidad: null,
    queEs:
      'Los que hacen falta si cada número tiene que bajar hasta el fondo. Nunca llegan a uno por número.',
  },
  calcular: ({ h = 4 }) => 2 ** h - 1 - h,
  ejemplo: {
    valores: { h: 4 },
    desarrollo: ['2⁴ − 1 − 4', '16 − 5', '11'],
  },
  limites:
    'Es el peor caso, con el árbol lleno. Con números al azar, casi todos se paran antes, y salen unas tres cuartas partes.',
  cita: { recurso: 'mit-6006-2020-lec08', lugar: 'p. 6' },
};

export default ecuacion;
