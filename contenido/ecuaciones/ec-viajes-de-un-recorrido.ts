import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-viajes-de-un-recorrido',
  titulo: 'Los viajes que cuesta recorrer una lista en orden',
  tex: 'v = \\left\\lceil \\frac{N}{B} \\right\\rceil',
  seLee: 'Los viajes son los datos partidos entre los que caben en un bloque, redondeando hacia arriba.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'datos',
      seLee: 'ene mayúscula',
      queEs: 'Cuántos datos hay que recorrer. Están seguidos en la memoria lejana.',
      unidad: ['dato', 'datos'],
      minimo: 1,
      maximo: 67108864,
      paso: 1,
      inicial: 1000,
      escala: 'logaritmica',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'tamaño del bloque',
      seLee: 'be mayúscula',
      queEs:
        'Cuántos datos trae cada viaje. Con bloques de 64 bytes y números de 4 bytes, como en este ordenador, son 16.',
      unidad: ['dato por bloque', 'datos por bloque'],
      minimo: 1,
      maximo: 1024,
      paso: 1,
      inicial: 16,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'v',
    nombre: 'viajes',
    seLee: 'uve',
    unidad: ['bloque', 'bloques'],
    queEs: 'Los bloques que se traen de la memoria lejana.',
    escala: 'logaritmica',
  },
  calcular: ({ N = 0, B = 1 }) => Math.ceil(N / B),
  ejemplo: {
    valores: { N: 1000, B: 16 },
    desarrollo: [
      '1000 / 16 = 62,5',
      'redondeando hacia arriba, 63',
      'el último viaje trae medio bloque útil',
    ],
  },
  limites:
    'Vale cuando se empieza por el principio de un bloque y se va en orden. Si la lista empieza a mitad de uno, hace falta a veces uno más. Si se salta de un lado a otro, puede llegar a hacer falta uno por dato. Y no dice cuánto dura cada uno.',
  cita: { recurso: 'slotin-2022-alg-08_external_memory_model', lugar: '«Cache-Aware Model»' },
};

export default ecuacion;
