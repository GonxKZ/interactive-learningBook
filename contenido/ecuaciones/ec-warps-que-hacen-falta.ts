import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-warps-que-hacen-falta',
  titulo: 'Los warps que hacen falta en cada SM',
  tex: 'n = \\min\\left(\\dfrac{C}{36 \\cdot 128},\\ \\dfrac{4 \\cdot 2{,}4}{a}\\right) \\cdot \\left(\\ell + a \\cdot \\dfrac{4}{2{,}4}\\right)',
  seLee:
    'El paréntesis de la izquierda son las vueltas que puede acabar un SM en un nanosegundo, con lo que dejen la memoria o las unidades. El de la derecha es lo que tarda un warp en dar una vuelta. Multiplicados son los warps que tiene que haber dando vueltas.',
  simbolos: [
    {
      id: 'C',
      tex: 'C',
      nombre: 'Velocidad de la memoria',
      seLee: 'ce',
      queEs: 'Lo que da la memoria de la tarjeta para los 36 SM. En cada vuelta, un warp lee 128 bytes.',
      unidad: 'GB/s',
      minimo: 50,
      maximo: 1000,
      paso: 2,
      inicial: 248,
      escala: 'lineal',
    },
    {
      id: 'a',
      tex: 'a',
      nombre: 'FFMA por lectura',
      seLee: 'a',
      queEs: 'Las que hace un warp, una detrás de otra, entre dos lecturas.',
      unidad: null,
      minimo: 1,
      maximo: 4096,
      paso: 1,
      inicial: 128,
      escala: 'logaritmica',
    },
    {
      id: 'l',
      tex: '\\ell',
      nombre: 'Latencia de una lectura',
      seLee: 'ele',
      queEs: 'Lo que tarda la memoria en contestar cuando casi nadie más le pide nada.',
      unidad: 'ns',
      minimo: 50,
      maximo: 1000,
      paso: 1,
      inicial: 287,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'n',
    nombre: 'Warps',
    seLee: 'ene',
    unidad: null,
    queEs: 'Los que tiene que haber en cada SM para que ni la memoria ni las unidades se queden esperando.',
  },
  calcular: ({ C = 248, a = 128, l = 287 }) => Math.min(C / (36 * 128), (4 * 2.4) / a) * (l + (a * 4) / 2.4),
  ejemplo: {
    valores: { C: 248, a: 128, l: 287 },
    desarrollo: ['mín(0,0538; 0,075) · (287 + 213)', '0,0538 · 500', '26,9'],
  },
  limites:
    'Vale para warps que lo hacen todo en fila, sin empezar nada antes de acabar lo anterior. Se queda corta cerca del máximo, porque la memoria tarda más cuando tiene muchas peticiones. El 36, el 4 y los 2,4 GHz son de esta GPU.',
  cita: { recurso: '17-2016-volkov-latency-hiding-thesis', lugar: '§4.5' },
};

export default ecuacion;
