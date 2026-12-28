import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-fresnel',
  titulo: 'Qué parte de la luz rebota en la superficie',
  tex: 'F = f_0 + (1 - f_0)(1 - \\cos \\theta)^5',
  seLee:
    'Lo que rebota es lo que rebota de frente, más lo que falta hasta 1 multiplicado por uno menos el coseno, elevado a cinco.',
  simbolos: [
    {
      id: 'f0',
      tex: 'f_0',
      nombre: 'lo que rebota de frente',
      seLee: 'efe sub cero',
      queEs:
        'Alrededor de 0,04 en el plástico, la madera o la piedra. En los metales es mucho mayor, y distinto en cada color.',
      unidad: null,
      minimo: 0.02,
      maximo: 1,
      paso: 0.01,
      inicial: 0.04,
      escala: 'lineal',
    },
    {
      id: 'theta',
      tex: '\\theta',
      nombre: 'el ángulo con el que llega',
      seLee: 'theta',
      queEs: 'Entre la luz y el espejito que la refleja. Con 90 grados pasa rozando.',
      unidad: '°',
      minimo: 0,
      maximo: 90,
      paso: 1,
      inicial: 0,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'F',
    nombre: 'la parte que rebota',
    seLee: 'efe',
    unidad: null,
    queEs: 'De 0 a 1. Lo que no rebota entra en el material.',
  },
  calcular: ({ f0 = 0.04, theta = 0 }) => f0 + (1 - f0) * (1 - Math.cos((theta * Math.PI) / 180)) ** 5,
  ejemplo: {
    valores: { f0: 0.04, theta: 60 },
    desarrollo: ['0,04 + (1 − 0,04) · (1 − cos 60°)⁵', '0,04 + 0,96 · 0,5⁵', '0,07'],
  },
  limites:
    'Es la aproximación de Schlick. Las fórmulas de Fresnel de verdad dependen de cuánto frena la luz el material, y cambian con el color.',
  cita: {
    recurso: '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph',
    lugar: 'p. 6, «Environment BRDF»',
  },
};

export default ecuacion;
