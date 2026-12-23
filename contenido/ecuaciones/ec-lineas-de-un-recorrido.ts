import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lineas-de-un-recorrido',
  titulo: 'El tope de las líneas que trae un BFS',
  tex: 'L = \\frac{51}{16}\\,n + \\frac{17}{16}\\,m',
  seLee: 'Las líneas son cincuenta y un dieciseisavos de ene más diecisiete dieciseisavos de eme.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'vértices',
      seLee: 'ene',
      queEs: 'Tienen que ocupar mucho más que la caché.',
      unidad: null,
      minimo: 1,
      maximo: 1000000000,
      paso: 1,
      inicial: 4194304,
      escala: 'logaritmica',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'aristas',
      seLee: 'eme',
      queEs: 'Las que hay en el array de vecinos.',
      unidad: null,
      minimo: 1,
      maximo: 10000000000,
      paso: 1,
      inicial: 33554432,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'L',
    nombre: 'líneas',
    seLee: 'ele',
    unidad: null,
    queEs: 'Las que hay que traer de la memoria, como mucho.',
  },
  calcular: ({ n = 4194304, m = 33554432 }) => (51 * n) / 16 + (17 * m) / 16,
  ejemplo: {
    valores: {
      n: 4194304,
      m: 33554432,
    },
    desarrollo: ['51 · 4 194 304 / 16 + 17 · 33 554 432 / 16', '13 369 344 + 35 651 584', '49 020 928'],
  },
  limites:
    'Con líneas de 64 bytes, números de 4 y la caché vacía. Supone que los vecinos caen en cualquier parte, y con unos números bien puestos salen muchas menos.',
  cita: {
    recurso: 'mit-6172-2018-lec22',
    lugar: 'p. 23',
  },
};

export default ecuacion;
