import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-cuantos-hilos-sirven',
  titulo: 'Con cuántos hilos empieza a mandar la memoria',
  tex: 'h = \\dfrac{C\\,B}{64\\,L}',
  seLee:
    'Los hilos que sirven son lo que tardan las cuentas, por lo que da la memoria, partido por los 64 bytes de cada línea y por las líneas que hay que traer.',
  simbolos: [
    {
      id: 'C',
      tex: 'C',
      nombre: 'las cuentas',
      seLee: 'ce',
      queEs: 'Lo que tardaría un hilo en hacer las cuentas de mil pasos con todos los datos a mano.',
      unidad: 'ns',
      minimo: 100,
      maximo: 5000,
      paso: 4,
      inicial: 624,
      escala: 'logaritmica',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'el ancho de banda',
      seLee: 'be',
      queEs: 'Lo que da la memoria entre todos los hilos. En este portátil se han medido 33,73 GB/s.',
      unidad: 'GB/s',
      minimo: 5,
      maximo: 1000,
      paso: 1,
      inicial: 34,
      escala: 'logaritmica',
    },
    {
      id: 'L',
      tex: 'L',
      nombre: 'las líneas que hay que traer',
      seLee: 'ele',
      queEs: 'Líneas de caché de 64 bytes que van o vienen de la memoria en esos mil pasos.',
      unidad: null,
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 125,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'h',
    nombre: 'hilos que sirven',
    seLee: 'hache',
    unidad: null,
    queEs: 'Con menos, mandan las cuentas y cada hilo ayuda. Con más, todos esperan a la memoria.',
  },
  // Un GB/s es un byte por nanosegundo, así que arriba y abajo hay bytes.
  calcular: ({ C = 624, B = 34, L = 125 }) => (C * B) / (64 * L),
  ejemplo: {
    valores: { C: 1000, B: 32, L: 100 },
    desarrollo: [
      'En los 1000 ns que duran las cuentas, la memoria puede dar 32 000 bytes',
      'Las 100 líneas son 6400',
      'Caben cinco veces, y con cinco hilos las cuentas tardan lo mismo que los datos',
    ],
  },
  limites:
    'Vale para cálculos en los que ningún paso espera al anterior. Si hay una cadena, manda ella con cualquier número de hilos. No cuenta lo que cuesta crear los hilos, y supone que las cuentas se reparten a partes iguales.',
  cita: {
    recurso: '16_pap_2006_asanovic_keutzer_patterson_view_from_berkeley_parallel_patterns',
    lugar: 'fig. 9, p. 45 (PDF 47)',
  },
};

export default ecuacion;
