import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-profundidad-guardada',
  titulo: 'Qué número se guarda para una distancia',
  tex: 'd = \\frac{\\frac{1}{n} - \\frac{1}{z}}{\\frac{1}{n} - \\frac{1}{f}}',
  seLee:
    'Lo que se guarda es cuánto ha bajado uno partido por la distancia desde el plano cercano, en partes de lo que baja hasta el lejano.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'el plano cercano',
      seLee: 'ene',
      queEs: 'Lo más cerca que puede estar algo sin que se corte. Lo elige quien pone la cámara.',
      unidad: 'm',
      minimo: 0.01,
      maximo: 1,
      paso: 0.01,
      inicial: 0.1,
      escala: 'logaritmica',
    },
    {
      id: 'z',
      tex: 'z',
      nombre: 'lo lejos que está el punto',
      seLee: 'zeta',
      queEs: 'Hacia delante, desde el ojo.',
      unidad: 'm',
      minimo: 1,
      maximo: 100,
      paso: 0.1,
      inicial: 1,
      escala: 'logaritmica',
    },
    {
      id: 'f',
      tex: 'f',
      nombre: 'el plano lejano',
      seLee: 'efe',
      queEs: 'A partir de ahí no se dibuja nada.',
      unidad: 'm',
      minimo: 100,
      maximo: 10_000,
      paso: 10,
      inicial: 1000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'd',
    nombre: 'lo que se guarda',
    seLee: 'de',
    unidad: null,
    queEs: 'Entre 0, que es el plano cercano, y 1, que es el lejano. Se escribe como un entero de 24 bits.',
  },
  calcular: ({ n = 0.1, z = 1, f = 1000 }) => (1 / n - 1 / z) / (1 / n - 1 / f),
  ejemplo: {
    valores: { n: 0.1, z: 1, f: 1000 },
    desarrollo: ['(1 / 0,1 − 1 / 1) / (1 / 0,1 − 1 / 1000)', '(10 − 1) / (10 − 0,001)', '0,9001'],
  },
  limites:
    'Es la de OpenGL con el valor ya pasado de 0 a 1. Hay motores que la dan la vuelta, con el 1 en el plano cercano, y la guardan en un `float` para repartir mejor los números.',
  cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 22, p. 177' },
};

export default ecuacion;
