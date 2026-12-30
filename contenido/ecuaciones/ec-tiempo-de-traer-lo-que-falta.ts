import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-de-traer-lo-que-falta',
  titulo: 'Lo que se tarda en traer lo que falta',
  tex: 't = \\frac{z \\cdot m}{d}',
  seLee: 'Las zonas que faltan, por lo que ocupa cada una, entre lo que lee el disco en un segundo.',
  simbolos: [
    {
      id: 'z',
      tex: 'z',
      nombre: 'las zonas que faltan',
      seLee: 'zeta',
      queEs: 'Las que se ven y no están en la memoria.',
      unidad: null,
      minimo: 1,
      maximo: 500,
      paso: 1,
      inicial: 42,
      escala: 'logaritmica',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'cada zona',
      seLee: 'eme',
      queEs: 'Su versión buena.',
      unidad: 'MB',
      minimo: 0.1,
      maximo: 100,
      paso: 0.1,
      inicial: 2,
      escala: 'logaritmica',
    },
    {
      id: 'd',
      tex: 'd',
      nombre: 'el disco',
      seLee: 'de',
      queEs: 'Lo que se puede leer sin quitárselo a nadie.',
      unidad: 'MB/s',
      minimo: 10,
      maximo: 10000,
      paso: 10,
      inicial: 120,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'la espera',
    seLee: 'te',
    unidad: 's',
    queEs: 'Hasta entonces se ve algo basto.',
    escala: 'logaritmica',
  },
  calcular: ({ z = 42, m = 2, d = 120 }) => (z * m) / d,
  ejemplo: { valores: { z: 42, m: 2, d: 120 }, desarrollo: ['42 · 2 / 120', '84 / 120', '0,7 s'] },
  limites:
    'Supone que el disco no hace otra cosa y que lo leído se puede usar tal como llega. Si hay que descomprimirlo, el límite puede estar ahí.',
  cita: { recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'pp. 122–127' },
};

export default ecuacion;
