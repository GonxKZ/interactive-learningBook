import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-paginas-de-un-segmento',
  titulo: 'Cuántas páginas toca un tramo de memoria',
  tex: 'P = \\left\\lceil \\frac{v + m}{T} \\right\\rceil - \\left\\lfloor \\frac{v}{T} \\right\\rfloor',
  seLee:
    'Las páginas son el final del tramo entre lo que mide una página, redondeado hacia arriba, menos el principio entre lo que mide una página, redondeado hacia abajo.',
  simbolos: [
    {
      id: 'v',
      tex: 'v',
      nombre: 'dirección del primer byte',
      seLee: 'uve',
      queEs: 'Dónde empieza el tramo. Muévela dentro de una página y mira cuándo aparece una página más.',
      unidad: ['byte', 'bytes'],
      minimo: 0,
      maximo: 20480,
      paso: 16,
      inicial: 15760,
      escala: 'lineal',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'tamaño en la memoria',
      seLee: 'eme',
      queEs: 'Cuántos bytes mide el tramo, contando los que hay que poner a cero.',
      unidad: ['byte', 'bytes'],
      minimo: 1,
      maximo: 20480,
      paso: 1,
      inicial: 648,
      escala: 'lineal',
    },
    {
      id: 'T',
      tex: 'T',
      nombre: 'tamaño de página',
      seLee: 'te',
      queEs:
        'Lo que mide una página. En x86-64 son 4096 bytes, y hay sistemas con AArch64 que usan 16\u202f384 o 65\u202f536.',
      unidad: ['byte', 'bytes'],
      minimo: 4096,
      maximo: 65536,
      paso: 4096,
      inicial: 4096,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'P',
    nombre: 'páginas',
    seLee: 'pe',
    unidad: ['página', 'páginas'],
    queEs: 'Cuántas páginas hay que proyectar para que quepa el tramo entero.',
  },
  calcular: ({ v = 0, m = 0, T = 4096 }) => Math.ceil((v + m) / T) - Math.floor(v / T),
  ejemplo: {
    valores: { v: 15760, m: 648, T: 4096 },
    desarrollo: [
      'El cuarto segmento de `mapa` empieza en `3d90`, que es 15\u202f760, y mide 648 bytes.',
      'Acaba en 15\u202f760 + 648 = 16\u202f408. Entre 4096 son 4,006, que hacia arriba da 5.',
      'Empieza en 15\u202f760. Entre 4096 son 3,85, que hacia abajo da 3.',
      '5 − 3 = 2 páginas, aunque mida mucho menos que una.',
    ],
  },
  limites:
    'Cuenta páginas de direcciones. Las de RAM pueden ser menos, porque una página que nadie toca no gasta ninguna. Y vale para un tramo suelto: si dos tramos con los mismos permisos caen en la misma página, sumar los resultados la cuenta dos veces.',
  cita: { recurso: '03-especificacion-1995-tis-elf-1.2', lugar: 'libro III, p. A-7 a A-9' },
};

export default ecuacion;
