import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-warps-que-caben',
  titulo: 'Cuántos warps caben en un SM según los registros de cada hilo',
  tex: 'W = \\min\\!\\left(48,\\ \\left\\lfloor \\dfrac{65\\,536}{32 \\cdot 8\\,\\lceil R/8 \\rceil} \\right\\rfloor\\right)',
  seLee:
    'Los warps que caben son los registros del SM partidos por los que se lleva un warp, que son treinta y dos veces los de un hilo redondeados hacia arriba a un múltiplo de ocho. Nunca más de cuarenta y ocho.',
  simbolos: [
    {
      id: 'R',
      tex: 'R',
      nombre: 'registros por hilo',
      seLee: 'erre',
      queEs: 'Los que dice el compilador en `Used … registers`.',
      unidad: null,
      minimo: 1,
      maximo: 255,
      paso: 1,
      inicial: 80,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'W',
    nombre: 'warps por SM',
    seLee: 'uve doble',
    unidad: 'warps',
    queEs:
      'Los que pueden estar dentro a la vez. Para saber los bloques, se divide entre los warps de un bloque y se tira lo que sobre.',
  },
  calcular: ({ R = 80 }) => Math.min(48, Math.floor(65536 / (32 * 8 * Math.ceil(R / 8)))),
  ejemplo: {
    valores: { R: 65 },
    desarrollo: [
      '65 registros se redondean a 72, el múltiplo de 8 siguiente',
      'Un warp se lleva 32 × 72 = 2304',
      '65 536 / 2304 = 28,4, así que caben 28 warps',
      'Con bloques de 256 hilos, que son 8 warps, entran 3 y sobra sitio para medio',
    ],
  },
  limites:
    'El redondeo a múltiplos de 8 cambia de una arquitectura a otra. NVIDIA lo da con un ejemplo de Volta, y en esta GPU coincide con lo que contesta `cudaOccupancyMaxActiveBlocksPerMultiprocessor` en todos los casos probados. Faltan además los otros dos límites, que son 24 bloques por SM y 100 KB de memoria compartida.',
  cita: { recurso: '17-2026-nvidia-ada-tuning-guide-13-5', lugar: '§1.4.1.1' },
};

export default ecuacion;
