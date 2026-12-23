import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-orden-o-copia',
  titulo: 'Lo que ocupa una orden al lado de una copia del lienzo',
  tex: 'q = 100 \\cdot \\frac{8\\,p}{4\\,a\\,h}',
  seLee:
    'Cien por ocho bytes de cada píxel cambiado, partido por cuatro bytes de cada píxel del lienzo. El lienzo tiene a por hache.',
  simbolos: [
    {
      id: 'p',
      tex: 'p',
      nombre: 'los píxeles que cambian',
      seLee: 'pe',
      queEs: 'De cada uno se guardan su sitio y el color que tenía, 4 bytes y otros 4.',
      unidad: null,
      minimo: 100,
      maximo: 10_000_000,
      paso: 100,
      inicial: 5000,
      escala: 'logaritmica',
    },
    {
      id: 'a',
      tex: 'a',
      nombre: 'el ancho del lienzo',
      seLee: 'a',
      queEs: 'En píxeles.',
      unidad: null,
      minimo: 100,
      maximo: 8000,
      paso: 100,
      inicial: 2000,
      escala: 'lineal',
    },
    {
      id: 'h',
      tex: 'h',
      nombre: 'el alto del lienzo',
      seLee: 'hache',
      queEs: 'También en píxeles.',
      unidad: null,
      minimo: 100,
      maximo: 8000,
      paso: 100,
      inicial: 1500,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'q',
    nombre: 'lo que ocupa la orden',
    seLee: 'cu',
    unidad: '%',
    queEs: 'En tanto por ciento de lo que ocupa una copia entera. Por encima de 100 sale mejor la copia.',
  },
  calcular: ({ p = 5000, a = 2000, h = 1500 }) => (100 * 8 * p) / (4 * a * h),
  ejemplo: {
    valores: { p: 5000, a: 2000, h: 1500 },
    desarrollo: [
      '100 · 8 · 5000 / (4 · 2000 · 1500)',
      '4\u202f000\u202f000 / 12\u202f000\u202f000',
      '0,33 %',
    ],
  },
  limites:
    'Los píxeles que cambian no pueden ser más que los del lienzo, así que lo peor que puede salir es un 200 %. Vale para órdenes que apuntan píxel a píxel. Si se comprime lo que se guarda, o si la orden se puede calcular al revés sin guardar nada, la cuenta es otra.',
  cita: { recurso: '15_lib_2014_nystrom_gpp_command', lugar: '«Undo and Redo»' },
};

export default ecuacion;
