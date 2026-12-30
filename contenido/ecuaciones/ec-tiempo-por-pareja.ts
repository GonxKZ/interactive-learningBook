import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-por-pareja',
  titulo: 'Cuánto tiempo le toca a cada pareja',
  tex: 't = \\frac{10^9}{f} \\cdot \\frac{2}{n\\,(n - 1)}',
  seLee: 'Los nanosegundos que dura un paso, repartidos entre ene por ene menos uno partido por dos parejas.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'los objetos',
      seLee: 'ene',
      queEs: 'Cuántas cosas hay en el mapa. Se compara cada una con todas las demás.',
      unidad: 'objetos',
      minimo: 10,
      maximo: 20000,
      paso: 10,
      inicial: 9000,
      escala: 'logaritmica',
    },
    {
      id: 'f',
      tex: 'f',
      nombre: 'los pasos por segundo',
      seLee: 'efe',
      queEs: 'Cuántas veces por segundo se repite la búsqueda.',
      unidad: 'pasos/s',
      minimo: 30,
      maximo: 240,
      paso: 10,
      inicial: 60,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'el tiempo por pareja',
    seLee: 'te',
    unidad: 'ns',
    queEs:
      'A 5 GHz, un ciclo dura 0,2 ns. Si se duplican los objetos, este tiempo se queda en la cuarta parte.',
  },
  calcular: ({ n = 9000, f = 60 }) => (1e9 / f) * (2 / (n * (n - 1))),
  ejemplo: {
    valores: { n: 9000, f: 60 },
    desarrollo: ['1 000 000 000 / 60 · 2 / (9000 · 8999)', '16 666 667 ns / 40 495 500 parejas', '0,41 ns'],
  },
  limites:
    'Supone un solo núcleo que no hace nada más en todo el paso. En un mapa de verdad, lo que está quieto no se compara con lo que está quieto, y las parejas son menos.',
  cita: { recurso: '15_lib_2014_nystrom_gpp_spatial_partition', lugar: '«Units on the field of battle»' },
};

export default ecuacion;
