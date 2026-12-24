import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-luz-de-una-pared',
  titulo: 'La luz que sale de una pared con una sola lámpara',
  tex: 'L = \\frac{\\rho}{\\pi} \\cdot \\frac{I}{r^2} \\cdot \\cos \\theta',
  seLee:
    'La luz que sale es lo que refleja la pared partido por pi, por lo que da la lámpara partido por la distancia al cuadrado, por el coseno del ángulo con el que llega.',
  simbolos: [
    {
      id: 'rho',
      tex: '\\rho',
      nombre: 'lo que refleja la pared',
      seLee: 'ro',
      queEs: 'El color, de 0 a 1. Una pared blanca tiene 0,8 y el asfalto, 0,1.',
      unidad: null,
      minimo: 0.05,
      maximo: 0.95,
      paso: 0.05,
      inicial: 0.8,
      escala: 'lineal',
    },
    {
      id: 'i',
      tex: 'I',
      nombre: 'lo que da la lámpara en esa dirección',
      seLee: 'i',
      queEs: 'Una bombilla de 800 lúmenes que alumbre igual a todos lados da 64.',
      unidad: ['candela', 'candelas'],
      minimo: 1,
      maximo: 2000,
      paso: 1,
      inicial: 64,
      escala: 'logaritmica',
    },
    {
      id: 'r',
      tex: 'r',
      nombre: 'la distancia',
      seLee: 'erre',
      queEs: 'De la lámpara a la pared.',
      unidad: 'm',
      minimo: 0.5,
      maximo: 20,
      paso: 0.5,
      inicial: 2,
      escala: 'logaritmica',
    },
    {
      id: 'theta',
      tex: '\\theta',
      nombre: 'el ángulo con el que llega',
      seLee: 'theta',
      queEs: 'Con 0 grados llega de frente. Con 90 pasa rozando y no la alumbra.',
      unidad: '°',
      minimo: 0,
      maximo: 90,
      paso: 1,
      inicial: 0,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'L',
    nombre: 'lo que sale hacia los ojos',
    seLee: 'ele',
    unidad: 'cd/m²',
    queEs: 'La luminancia. En una pared mate es la misma se mire desde donde se mire.',
  },
  calcular: ({ rho = 0.8, i = 64, r = 2, theta = 0 }) =>
    ((rho / Math.PI) * i * Math.cos((theta * Math.PI) / 180)) / r ** 2,
  ejemplo: {
    valores: { rho: 0.8, i: 64, r: 2, theta: 60 },
    desarrollo: ['0,8 / 3,1416 · 64 / 2² · cos 60°', '0,2546 · 16 · 0,5', '2,04 cd/m²'],
  },
  limites:
    'Vale para una lámpara pequeña y sin nada en medio, y para una pared mate. Le falta el brillo, y toda la luz que llega rebotada desde otros sitios.',
  cita: {
    recurso: '15_pap_2014_lagarde_de_rousiers_moving_frostbite_to_pbr_v3',
    lugar: '§ 4.4, ecuación 13',
  },
};

export default ecuacion;
