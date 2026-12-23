import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-indice-de-una-tabla',
  titulo: 'Qué línea toca en cada tabla',
  tex: 'i = \\left\\lfloor \\frac{v}{2^{12 + 9n}} \\right\\rfloor \\bmod 512',
  seLee:
    'La línea es el resto de dividir entre 512 el cociente de la dirección entre dos elevado a doce más nueve por el piso.',
  simbolos: [
    {
      id: 'v',
      tex: 'v',
      nombre: 'dirección virtual',
      seLee: 'uve',
      queEs: 'La dirección que se quiere traducir, sin los 16 bits de arriba.',
      unidad: null,
      minimo: 0,
      maximo: 140_737_488_355_327,
      paso: 1,
      inicial: 93_824_992_247_824,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'piso',
      seLee: 'ene',
      queEs: 'Cuántas tablas quedan por debajo. Es 0 en la última, la PT, y 3 en la primera, la PML4.',
      unidad: null,
      minimo: 0,
      maximo: 3,
      paso: 1,
      inicial: 0,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'i',
    nombre: 'línea',
    seLee: 'i',
    unidad: null,
    queEs:
      'Qué entrada hay que leer, de la 0 a la 511. Su dirección física es el principio de la tabla más ocho veces este número.',
  },
  calcular: ({ v = 0, n = 0 }) => Math.floor(v / 2 ** (12 + 9 * n)) % 512,
  ejemplo: {
    valores: { v: 93_824_992_247_824, n: 1 },
    desarrollo: [
      'La dirección 0x555555558010 es 93\u202F824\u202F992\u202F247\u202F824. Buscamos la línea de la PD, que tiene una tabla por debajo.',
      '2 elevado a 12 + 9 × 1 es 2²¹ = 2\u202F097\u202F152, lo que cubre una línea de la PD.',
      '93\u202F824\u202F992\u202F247\u202F824 entre 2\u202F097\u202F152 da 44\u202F739\u202F242, y sobra algo que aquí no importa.',
      '44\u202F739\u202F242 entre 512 da 87\u202F381 y sobran 170. Es la línea 170.',
    ],
  },
  limites:
    'Vale para tablas de 512 entradas y páginas de 4 KiB, en x86-64, en Sv39 y en AArch64. Con otras páginas cambian el 12, el 9 y el 512. Con 57 bits hay un piso más, el 4.',
  cita: { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.5.4' },
};

export default ecuacion;
