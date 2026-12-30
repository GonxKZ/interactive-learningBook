import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-tarda-fork',
  titulo: 'Lo que tarda `fork` según la memoria del padre',
  tex: 't = t_0 + \\frac{M}{P} \\cdot c',
  seLee:
    'El tiempo es lo que cuesta crear un proceso vacío más las páginas que ha escrito el padre, multiplicadas por lo que cuesta cada una.',
  simbolos: [
    {
      id: 't0',
      tex: 't_0',
      nombre: 'coste fijo',
      seLee: 'te cero',
      queEs:
        'Lo que tarda con un padre que no tiene casi nada. En «Un programa en marcha» se midieron 110 microsegundos.',
      unidad: 'µs',
      minimo: 0,
      maximo: 200,
      paso: 10,
      inicial: 110,
      escala: 'lineal',
    },
    {
      id: 'M',
      tex: 'M',
      nombre: 'memoria escrita por el padre',
      seLee: 'eme',
      queEs:
        'La que ha escrito, y no la que ha pedido. Las páginas sin estrenar no tienen entrada que copiar.',
      unidad: 'MiB',
      minimo: 1,
      maximo: 16_384,
      paso: 1,
      inicial: 1024,
      escala: 'logaritmica',
    },
    {
      id: 'P',
      tex: 'P',
      nombre: 'tamaño de página',
      seLee: 'pe',
      queEs: 'Cada página es una entrada que copiar. Con páginas de 2048 KiB hay 512 veces menos.',
      unidad: 'KiB',
      minimo: 4,
      maximo: 2048,
      paso: 2044,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'c',
      tex: 'c',
      nombre: 'coste por página',
      seLee: 'ce',
      queEs:
        'Copiar la entrada, quitarle el permiso de escribir y apuntar que el marco tiene un dueño más. Sale de restar la primera fila de aquella medida a la última.',
      unidad: 'µs',
      minimo: 0.05,
      maximo: 0.3,
      paso: 0.01,
      inicial: 0.13,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo de `fork`',
    seLee: 'te',
    unidad: 'µs',
    queEs: 'Lo que está parado el padre. No incluye las copias que vengan después.',
  },
  // Dividir MiB entre KiB esconde un factor de 1024: en la línea con números cada valor lleva su unidad.
  unidadesDentro: true,
  calcular: ({ t0 = 0, M = 0, P = 4, c = 0 }) => t0 + ((M * 1024) / P) * c,
  ejemplo: {
    valores: { t0: 110, M: 1024, P: 4, c: 0.13 },
    desarrollo: [
      '1024 MiB son 1\u202F048\u202F576 KiB. Entre 4 dan 262\u202F144 páginas.',
      'Por 0,13 microsegundos son 34\u202F079.',
      'Con los 110 del principio, 34\u202F189 microsegundos, algo más de 34 milisegundos. Se midieron 34\u202F122.',
    ],
  },
  limites:
    'Es una recta ajustada a una medida en una máquina. Con 64 y con 256 MiB salieron unos 0,16 microsegundos por página. Los `fork` se hicieron seguidos y sin escribir entre medias, así que el permiso solo hubo que quitarlo la primera vez. Quitarlo en todas añade algo más de una décima parte. Si se quitan los permisos en páginas que otros núcleos tienen en la TLB, hay que sumar los avisos. Con páginas de 2 MiB no se ha medido.',
  cita: { recurso: '03-especificacion-2025-man-man2_fork', lugar: 'NOTES' },
};

export default ecuacion;
