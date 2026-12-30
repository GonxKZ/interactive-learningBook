import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-de-disco',
  titulo: 'Cuánto tarda un disco que gira en leer un trozo',
  tex: 'T = b + \\frac{30\\,000}{r} + \\frac{n}{v}',
  seLee:
    'El tiempo es la búsqueda, más treinta mil entre las vueltas por minuto, más el tamaño entre la velocidad.',
  simbolos: [
    {
      id: 'b',
      tex: 'b',
      nombre: 'búsqueda',
      seLee: 'be',
      queEs: 'Lo que tarda el brazo en llegar a la pista. Con cero, el brazo ya estaba allí.',
      unidad: 'ms',
      minimo: 0,
      maximo: 20,
      paso: 0.5,
      inicial: 9,
      escala: 'lineal',
    },
    {
      id: 'r',
      tex: 'r',
      nombre: 'vueltas por minuto',
      seLee: 'erre',
      queEs:
        'La velocidad a la que gira el plato. Una vuelta dura 60\u202f000 ms entre r, y de media hay que esperar media.',
      unidad: ['vuelta/min', 'vueltas/min'],
      minimo: 5400,
      maximo: 15000,
      paso: 600,
      inicial: 7200,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'tamaño del trozo',
      seLee: 'ene',
      queEs: 'Cuántos kilobytes se leen seguidos. Súbelo y mira cuándo empieza a pesar más que lo demás.',
      unidad: 'kB',
      minimo: 1,
      maximo: 100000,
      paso: 1,
      inicial: 4,
      escala: 'logaritmica',
    },
    {
      id: 'v',
      tex: 'v',
      nombre: 'velocidad de transferencia',
      seLee: 'uve',
      queEs:
        'Lo que pasa bajo la cabeza cuando ya está en su sitio. 105 MB/s son 105 kB en cada milisegundo.',
      unidad: 'MB/s',
      minimo: 50,
      maximo: 300,
      paso: 5,
      inicial: 105,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'tiempo de la lectura',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Lo que pasa, de media, desde que se pide el trozo hasta que ha llegado entero.',
  },
  calcular: ({ b = 0, r = 7200, n = 0, v = 105 }) => b + 30_000 / r + n / v,
  ejemplo: {
    valores: { b: 9, r: 7200, n: 4, v: 105 },
    desarrollo: [
      'El brazo tarda 9 ms en llegar.',
      'Una vuelta dura 60\u202f000 / 7200 = 8,33 ms, y de media se espera media: 4,17 ms.',
      'Cuatro kilobytes a 105 kB por milisegundo son 4 / 105 = 0,04 ms.',
      '9 + 4,17 + 0,04 = 13,21 ms. Casi todo se ha ido en colocarse.',
    ],
  },
  limites:
    'Es una media de un disco sin nada más que hacer. No cuenta la caché del propio disco, ni las peticiones que se ordenan para ahorrar viajes, ni que las pistas de fuera pasan más bytes por vuelta que las de dentro. Un SSD no tiene ni brazo ni plato, y esta fórmula no le sirve.',
  cita: { recurso: '03-libro-2023-ostep-37-file-disks', lugar: '§37.4, pp. 6-8' },
};

export default ecuacion;
