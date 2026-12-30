import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-claves-que-se-leen-de-mas',
  titulo: 'Claves que se leen para saber que una no está',
  tex: 'C = \\dfrac{16\\,\\alpha\\,g}{2^{b}}',
  seLee: 'Las claves que hay en los grupos mirados, partidas por los valores que puede tener H2.',
  simbolos: [
    {
      id: 'alfa',
      tex: '\\alpha',
      nombre: 'carga',
      seLee: 'alfa',
      queEs: 'La parte de las casillas que tiene una clave.',
      unidad: null,
      minimo: 0.05,
      maximo: 0.95,
      paso: 0.005,
      inicial: 0.875,
      escala: 'lineal',
    },
    {
      id: 'g',
      tex: 'g',
      nombre: 'grupos mirados',
      seLee: 'ge',
      queEs: 'Cuántos grupos recorre de media una búsqueda que no encuentra la clave.',
      unidad: null,
      minimo: 1,
      maximo: 6,
      paso: 0.01,
      inicial: 2.12,
      escala: 'lineal',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'bits de H2',
      seLee: 'be',
      queEs: 'Cuántos bits del hash se guardan en el byte de control.',
      unidad: null,
      minimo: 0,
      maximo: 7,
      paso: 1,
      inicial: 7,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'claves leídas',
    seLee: 'ce',
    unidad: null,
    queEs: 'De media, las claves que coinciden en H2 sin ser la buscada.',
  },
  calcular: ({ alfa = 0.875, g = 2.12, b = 7 }) => (16 * alfa * g) / 2 ** b,
  ejemplo: {
    valores: { alfa: 0.875, g: 2.12, b: 7 },
    desarrollo: ['16 · 0,875 · 2,12 / 2⁷', '29,68 / 128', '0,23'],
  },
  limites:
    'Supone que H2 toma todos sus valores por igual y que los grupos mirados están igual de llenos que los demás. Los que obligan a seguir están llenos del todo, así que lo medido queda un poco por encima.',
  cita: { recurso: 'abseil-2026-swisstables', lugar: '«Metadata Lookup»' },
};

export default ecuacion;
