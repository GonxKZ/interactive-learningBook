import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-de-mover-un-vector',
  titulo: 'Lo menos que se tarda, según cuántas veces pase el vector por el bus de memoria',
  tex: 't = \\dfrac{4\\,v\\,n}{B}',
  seLee:
    'El tiempo es cuatro bytes, por las veces que se lee o se escribe el vector, por los números que tiene, partido por lo que da la memoria.',
  simbolos: [
    {
      id: 'v',
      tex: 'v',
      nombre: 'pasadas por la memoria',
      seLee: 'uve',
      queEs:
        'Cuántas veces se lee o se escribe el vector entero. Copiarlo son dos. Reducir y recorrer, tres.',
      unidad: null,
      minimo: 1,
      maximo: 8,
      paso: 1,
      inicial: 3,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'los números, en millones',
      seLee: 'ene',
      queEs: 'Enteros de 4 bytes. El vector del capítulo tiene 67 millones.',
      unidad: 'millones',
      minimo: 1,
      maximo: 512,
      paso: 1,
      inicial: 67,
      escala: 'logaritmica',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'ancho de banda',
      seLee: 'be',
      queEs: 'Lo que da la memoria de la GPU cuando la mitad de lo que pasa se lee y la otra se escribe.',
      unidad: 'GB/s',
      minimo: 20,
      maximo: 1000,
      paso: 10,
      inicial: 240,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo mínimo',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Lo que tardan los datos en ir y venir, aunque las cuentas no costaran nada.',
  },
  // Millones de números por 4 bytes son megabytes, y 1 GB/s es 1 MB por milisegundo.
  calcular: ({ v = 3, n = 67, B = 240 }) => (4 * v * n) / B,
  ejemplo: {
    valores: { v: 3, n: 60, B: 240 },
    desarrollo: [
      '60 millones de enteros ocupan 240 MB',
      'Tres pasadas mueven 720 MB',
      'A 240 GB/s, que son 240 MB por milisegundo, tardan 3 ms',
    ],
  },
  limites:
    'Solo cuenta la memoria. Si el kernel hace muchas cuentas con cada número, o si los datos ya están en la caché L2, manda otra cosa. Tampoco cuenta las lecturas pequeñas que se hacen para que los bloques se pongan de acuerdo.',
  cita: { recurso: '17-2016-merrill-garland-decoupled-lookback-scan', lugar: 'p. 1 y 4' },
};

export default ecuacion;
