import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-rayos-que-tocan',
  titulo: 'Qué parte de los rayos toca una caja',
  tex: 'p = 100 \\cdot \\frac{2\\,(x\\,y + y\\,z + z\\,x)}{4\\,\\pi \\cdot 3^2}',
  seLee: 'El área de la caja partida por el área de una esfera de tres metros de radio, en tanto por ciento.',
  simbolos: [
    {
      id: 'x',
      tex: 'x',
      nombre: 'el ancho',
      seLee: 'equis',
      queEs: 'El ancho de la caja.',
      unidad: 'm',
      minimo: 0.1,
      maximo: 3.4,
      paso: 0.1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'y',
      tex: 'y',
      nombre: 'el alto',
      seLee: 'i griega',
      queEs: 'El alto. Hazlo muy pequeño y verás que la losa sigue recibiendo muchos rayos.',
      unidad: 'm',
      minimo: 0.1,
      maximo: 3.4,
      paso: 0.1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'z',
      tex: 'z',
      nombre: 'el fondo',
      seLee: 'zeta',
      queEs: 'El fondo de la caja.',
      unidad: 'm',
      minimo: 0.1,
      maximo: 3.4,
      paso: 0.1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'p',
    nombre: 'los rayos que la tocan',
    seLee: 'pe',
    unidad: '%',
    queEs: 'De todos los rayos que cruzan la esfera, los que pasan por la caja.',
  },
  calcular: ({ x = 2, y = 2, z = 2 }) => (100 * 2 * (x * y + y * z + z * x)) / (4 * Math.PI * 9),
  ejemplo: {
    valores: { x: 2, y: 2, z: 2 },
    desarrollo: ['100 · 2 · (4 + 4 + 4) / (4 π · 9)', '100 · 24 / 113,1', '21,2 %'],
  },
  limites:
    'Vale si la caja está entera dentro de la esfera y los rayos llegan por igual desde todas partes. Con los disparos de un juego, que van casi horizontales, una losa tumbada recibe muchos menos.',
  cita: { recurso: '15_pap_2019_catto_dynamic_bounding_volume_hierarchies_gdc', lugar: 'pp. 9 y 68' },
};

export default ecuacion;
