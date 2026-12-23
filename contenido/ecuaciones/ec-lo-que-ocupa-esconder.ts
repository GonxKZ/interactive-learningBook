import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-ocupa-esconder',
  titulo: 'Lo que ocupan los datos escondidos',
  tex: 'M = n \\left( 8 + \\max\\left(32,\\ 16 \\left\\lceil \\frac{d + 8}{16} \\right\\rceil \\right) \\right)',
  seLee:
    'El número de objetos por lo que ocupa cada uno, que son los 8 bytes del puntero y un bloque con los datos y los 8 bytes que apunta el asignador, redondeado hacia arriba a un múltiplo de 16 y nunca menor que 32.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'los objetos',
      seLee: 'ene',
      queEs: 'Cuántos hay a la vez.',
      unidad: null,
      minimo: 1,
      maximo: 1000000,
      paso: 1,
      inicial: 100000,
      escala: 'logaritmica',
    },
    {
      id: 'd',
      tex: 'd',
      nombre: 'los datos de cada uno',
      seLee: 'de',
      queEs: 'Lo que ocuparía el objeto con los datos a la vista. 20 la chispa y 5040 el emisor.',
      unidad: 'bytes',
      minimo: 1,
      maximo: 8192,
      paso: 1,
      inicial: 20,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'la memoria con PImpl',
    seLee: 'eme',
    unidad: 'bytes',
    queEs: 'Los punteros y los bloques. Con los datos a la vista serían n · d.',
    escala: 'logaritmica',
  },
  calcular: ({ n = 100000, d = 20 }) => n * (8 + Math.max(32, 16 * Math.ceil((d + 8) / 16))),
  ejemplo: {
    valores: { n: 100000, d: 20 },
    desarrollo: ['100 000 · (8 + max(32, 16 · ⌈28 / 16⌉))', '100 000 · (8 + 32)', '4 000 000 bytes'],
  },
  limites:
    'Los redondeos son los de glibc en una máquina de 64 bits, y otro asignador hace los suyos. A partir de unos 128 KB, glibc pide el bloque al sistema y lo redondea a páginas enteras.',
  cita: { recurso: '04-especificacion-2026-gnu-glibc-memory-manual', lugar: '§3.2.3.6 y §3.2.3.7' },
};

export default ecuacion;
