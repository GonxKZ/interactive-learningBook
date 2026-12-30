import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-ancho-de-banda-por-retardo',
  titulo: 'Cuántos datos hay que tener en vuelo',
  tex: 'V = \\frac{B \\cdot T}{8}',
  seLee: 'Los datos en vuelo son el ancho de banda por el tiempo de ida y vuelta, entre ocho.',
  simbolos: [
    {
      id: 'B',
      tex: 'B',
      nombre: 'ancho de banda',
      seLee: 'be',
      queEs:
        'Lo que deja pasar el tramo más estrecho del camino. Un megabit por segundo son mil bits por milisegundo.',
      unidad: 'Mbit/s',
      minimo: 1,
      maximo: 10_000,
      paso: 1,
      inicial: 10,
      escala: 'logaritmica',
    },
    {
      id: 'T',
      tex: 'T',
      nombre: 'tiempo de ida y vuelta',
      seLee: 'te',
      queEs: 'Lo que tarda en volver la confirmación del primer byte.',
      unidad: 'ms',
      minimo: 0.1,
      maximo: 300,
      paso: 0.1,
      inicial: 100,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'V',
    nombre: 'datos en vuelo',
    seLee: 'uve',
    unidad: 'kB',
    queEs: 'La ventana que hace falta para que la línea no se quede parada, en miles de bytes.',
  },
  calcular: ({ B = 0, T = 0 }) => (B * T) / 8,
  ejemplo: {
    valores: { B: 10, T: 100 },
    desarrollo: [
      '10 megabits por segundo son 10\u202F000 bits en cada milisegundo.',
      'Por 100 milisegundos, 1\u202F000\u202F000 de bits.',
      'Entre 8 son 125\u202F000 bytes, 125 kB. Contados de 1024 en 1024 son 122,1 KB, como los da Grigorik.',
      'Con una ventana de 16 KB se manda la octava parte y luego se espera.',
    ],
  },
  limites:
    'Supone un camino con el mismo retardo todo el rato. Si se mete más de lo que cabe, el resto espera en alguna cola y el retardo sube. En una conexión de TCP manda la menor de las dos ventanas, la de recepción y la de congestión.',
  cita: {
    recurso: '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp',
    lugar: '«Bandwidth-Delay Product»',
  },
};

export default ecuacion;
