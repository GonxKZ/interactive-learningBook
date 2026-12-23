import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-alias-de-un-bit',
  titulo: 'La dirección que corresponde a un bit',
  tex: 'A = B + 32\\,d + 4\\,n',
  seLee:
    'La dirección del alias es el principio de los alias, más treinta y dos veces la distancia en bytes, más cuatro veces el número del bit.',
  simbolos: [
    {
      id: 'B',
      tex: 'B',
      nombre: 'principio de los alias',
      seLee: 'be',
      queEs:
        'Dónde empiezan los alias de la zona. Es `0x22000000` (570 425 344) para la SRAM y `0x42000000` (1 107 296 256) para los periféricos.',
      unidad: null,
      minimo: 0x22000000,
      maximo: 0x42000000,
      paso: 0x20000000,
      inicial: 0x22000000,
      escala: 'lineal',
    },
    {
      id: 'd',
      tex: 'd',
      nombre: 'distancia',
      seLee: 'de',
      queEs:
        'Cuántos bytes hay desde el principio de la zona, `0x20000000` o `0x40000000`, hasta el byte en el que está el bit.',
      unidad: ['byte', 'bytes'],
      minimo: 0,
      maximo: 0xfffff,
      paso: 1,
      inicial: 256,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'número del bit',
      seLee: 'ene',
      queEs: 'Qué bit es dentro de su byte, del 0 al 7, contando desde el de menos peso.',
      unidad: null,
      minimo: 0,
      maximo: 7,
      paso: 1,
      inicial: 5,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'A',
    nombre: 'dirección del alias',
    seLee: 'a',
    unidad: null,
    queEs: 'La dirección de la palabra que, al escribir en ella, cambia solo ese bit.',
  },
  calcular: ({ B = 0, d = 0, n = 0 }) => B + 32 * d + 4 * n,
  ejemplo: {
    valores: { B: 0x22000000, d: 0x100, n: 5 },
    desarrollo: [
      'El bit 5 de la palabra `0x20000100` está en el byte `0x20000100`, a `0x100` del principio de la SRAM. Son 256 bytes.',
      '256 × 32 = 8192, que en hexadecimal es `0x2000`.',
      '5 × 4 = 20, que es `0x14`.',
      '`0x22000000` + `0x2000` + `0x14` = `0x22002014`.',
    ],
  },
  limites:
    'Vale para el primer megabyte de la SRAM y el primero de los periféricos, y solo en los chips que llevan *bit-banding*. Si el bit está en el segundo, el tercero o el cuarto byte de una palabra, la distancia es la de ese byte: el bit 13 de `0x20000100` es el bit 5 de `0x20000101`. Sale lo mismo si se deja la distancia de la palabra y se cuenta el bit del 0 al 31.',
  cita: { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.2.5, p. 2-17' },
};

export default ecuacion;
