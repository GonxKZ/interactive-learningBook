import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-limite-de-un-fotograma',
  titulo: 'Lo menos que puede tardar un fotograma',
  tex: 't = s + \\frac{w - s}{p}',
  seLee: 'Lo que no se puede partir, y el resto del trabajo repartido entre los núcleos.',
  simbolos: [
    {
      id: 's',
      tex: 's',
      nombre: 'lo que no se parte',
      seLee: 'ese',
      queEs: 'Lo que hace un núcleo solo mientras los demás esperan.',
      unidad: 'ms',
      minimo: 0,
      maximo: 50,
      paso: 0.5,
      inicial: 14,
      escala: 'lineal',
    },
    {
      id: 'w',
      tex: 'w',
      nombre: 'todo el trabajo',
      seLee: 'uve doble',
      queEs: 'Lo que tardaría un solo núcleo.',
      unidad: 'ms',
      minimo: 50,
      maximo: 500,
      paso: 1,
      inicial: 100,
      escala: 'lineal',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'los núcleos',
      seLee: 'pe',
      queEs: 'Los que se pueden dedicar al juego.',
      unidad: 'núcleos',
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 6,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'lo menos que puede tardar',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Más núcleos bajan el segundo sumando y dejan igual el primero.',
  },
  calcular: ({ s = 14, w = 100, p = 6 }) => s + (w - s) / p,
  ejemplo: {
    valores: { s: 14, w: 100, p: 6 },
    desarrollo: ['14 + (100 − 14) / 6', '14 + 14,33', '28,33 ms'],
  },
  limites:
    'Es la ley de Amdahl escrita en milisegundos. Da un suelo, porque supone que lo demás se reparte sin perder nada. Si hay una cadena de trabajos larga, el fotograma tampoco puede durar menos que ella.',
  cita: { recurso: 'hill-marty-2008-amdahl-multicore', lugar: 'p. 34, recuadro «Amdahl’s Law»' },
};

export default ecuacion;
