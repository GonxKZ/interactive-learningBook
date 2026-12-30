import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-fallos-por-bloques',
  titulo: 'Los fallos de una multiplicación por bloques',
  tex: 'F = \\frac{n^3}{4 b}',
  seLee: 'Los fallos son el cubo del lado de la matriz dividido entre cuatro veces el lado del bloque.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'lado de la matriz',
      seLee: 'ene',
      queEs: 'Filas y columnas de cada matriz. Al doblarlo, los fallos se multiplican por ocho.',
      unidad: null,
      minimo: 64,
      maximo: 4096,
      paso: 8,
      inicial: 240,
      escala: 'logaritmica',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'lado del bloque',
      seLee: 'be',
      queEs:
        'Filas y columnas de cada trozo. Con bloques más grandes hay menos fallos, mientras quepan tres a la vez en la caché.',
      unidad: null,
      minimo: 8,
      maximo: 64,
      paso: 8,
      inicial: 16,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'F',
    nombre: 'fallos',
    seLee: 'efe',
    unidad: 'líneas',
    queEs: 'Líneas de 64 bytes que hay que traer para multiplicar las dos matrices.',
  },
  calcular: ({ n = 240, b = 16 }) => n ** 3 / (4 * b),
  ejemplo: {
    valores: { n: 240, b: 16 },
    desarrollo: ['240³ / (4 · 16)', '13\u202f824\u202f000 / 64', '216\u202f000'],
  },
  limites:
    'Vale para líneas de ocho números, no cuenta las líneas de la matriz del resultado y solo se cumple si caben a la vez tres bloques. En una caché de 8 KiB el lado no puede pasar de 18, y con bloques de 40 hay veinte veces más fallos de los que salen aquí. Tampoco cuenta los conflictos.',
  cita: { recurso: 'cmu-15213-2015-12-cache-memories', lugar: 'pp. 42 a 44' },
};

export default ecuacion;
