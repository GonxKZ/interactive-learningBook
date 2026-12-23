import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-cuanto-juntar-antes-de-escribir',
  titulo: 'Cuánto hay que juntar antes de escribir',
  tex: 'D = \\frac{F}{1 - F} \\cdot R \\cdot t',
  seLee:
    'El tamaño es la parte que se quiere aprovechar entre la que se deja perder, por la velocidad del disco y por lo que tarda en colocarse.',
  simbolos: [
    {
      id: 'F',
      tex: 'F',
      nombre: 'parte aprovechada',
      seLee: 'efe',
      queEs:
        'Qué parte del tiempo quieres que el disco esté escribiendo. Con 0,5, la mitad. Acércala a 1 y mira lo que pide a cambio.',
      unidad: null,
      minimo: 0.1,
      maximo: 0.99,
      paso: 0.01,
      inicial: 0.9,
      escala: 'lineal',
    },
    {
      id: 'R',
      tex: 'R',
      nombre: 'velocidad del disco',
      seLee: 'erre',
      queEs: 'Lo que escribe por segundo cuando ya está colocado.',
      unidad: 'MB/s',
      minimo: 20,
      maximo: 300,
      paso: 10,
      inicial: 100,
      escala: 'lineal',
    },
    {
      id: 't',
      tex: 't',
      nombre: 'tiempo de colocarse',
      seLee: 'te',
      queEs: 'Lo que tarda en llegar al sitio antes de poder escribir.',
      unidad: 'ms',
      minimo: 1,
      maximo: 20,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'D',
    nombre: 'tamaño de cada escritura',
    seLee: 'de',
    unidad: 'MB',
    queEs: 'Lo que hay que juntar en la memoria antes de mandarlo al disco de una vez.',
  },
  unidadesDentro: true,
  calcular: ({ F = 0.9, R = 100, t = 10 }) => (F / (1 - F)) * R * (t / 1000),
  ejemplo: {
    valores: { F: 0.9, R: 100, t: 10 },
    desarrollo: [
      'En los 10 ms que tarda en colocarse, este disco podría haber escrito 100 · 0,01 = 1 MB.',
      'Para aprovechar el 90 % hay que escribir durante nueve veces más tiempo del que se pierde: 0,9 / 0,1 = 9.',
      '9 · 1 = 9 MB en cada viaje.',
    ],
  },
  limites:
    'Supone un viaje por cada escritura y nada más en marcha. Con F = 1 no hay tamaño que valga, porque colocarse siempre cuesta algo.',
  cita: { recurso: '03-libro-2023-ostep-43-file-lfs', lugar: '§43.3, pp. 4-5' },
};

export default ecuacion;
