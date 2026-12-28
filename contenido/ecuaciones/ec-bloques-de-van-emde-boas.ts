import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-bloques-de-van-emde-boas',
  titulo: 'Los bloques que toca una búsqueda, como mucho',
  tex: 'T = 2 + \\frac{4 \\log_2 N}{\\log_2 B}',
  seLee:
    'Los bloques son dos más cuatro veces los pisos del árbol, partido por los pisos que tendría un árbol del tamaño de un bloque.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'nodos del árbol',
      seLee: 'ene',
      queEs: 'Multiplicarlo por mil añade diez pisos.',
      unidad: null,
      minimo: 15,
      maximo: 4294967295,
      paso: 1,
      inicial: 1048575,
      escala: 'logaritmica',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'nodos en un bloque',
      seLee: 'be',
      queEs:
        'Con nodos de 12 bytes, en una línea de 64 caben cinco; en una página de 4096, 341, y en un bloque de 64 KiB, 5461.',
      unidad: null,
      minimo: 2,
      maximo: 65536,
      paso: 1,
      inicial: 341,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'bloques',
    seLee: 'te',
    unidad: ['bloque', 'bloques'],
    queEs: 'Lo más que puede llegar a tocar una búsqueda de arriba abajo.',
    escala: 'logaritmica',
  },
  calcular: ({ N = 1048575, B = 341 }) => 2 + (4 * Math.log2(N)) / Math.log2(B),
  ejemplo: {
    valores: { N: 16777215, B: 256 },
    desarrollo: [
      'El árbol tiene 24 pisos, y cuatro por 24 son 96.',
      'Un árbol de 256 nodos tendría 8.',
      '96 / 8 = 12, y dos más, 14 bloques.',
    ],
  },
  limites:
    'Es un tope, y lo que se cuenta con un programa queda bastante por debajo. Con bloques pequeños no dice nada útil, porque sale más de lo que mide el camino. Supone que los bloques pueden empezar en cualquier sitio.',
  cita: { recurso: 'demaine-2002-cache-oblivious', lugar: 'p. 17, teorema 8' },
};

export default ecuacion;
