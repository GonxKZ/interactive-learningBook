import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-coste-reducido',
  titulo: 'El mismo tramo, sin la altura',
  tex: 'r = c + f_v - f_u',
  seLee: 'Lo que queda es ce más efe de uve menos efe de u.',
  simbolos: [
    {
      id: 'c',
      tex: 'c',
      nombre: 'coste',
      seLee: 'ce',
      queEs: 'Lo que gasta el coche en ir de u a v. Puede ser negativo.',
      unidad: null,
      minimo: -100,
      maximo: 100,
      paso: 1,
      inicial: -11,
      escala: 'lineal',
    },
    {
      id: 'b',
      tex: 'f_v',
      nombre: 'lo que falta al llegar',
      seLee: 'efe de uve',
      queEs: 'Lo que costaría subir desde v hasta la altura de Puerto.',
      unidad: null,
      minimo: 0,
      maximo: 100,
      paso: 1,
      inicial: 20,
      escala: 'lineal',
    },
    {
      id: 'a',
      tex: 'f_u',
      nombre: 'lo que falta al salir',
      seLee: 'efe de u',
      queEs: 'Lo mismo, desde u.',
      unidad: null,
      minimo: 0,
      maximo: 100,
      paso: 1,
      inicial: 0,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'r',
    nombre: 'coste reducido',
    seLee: 'erre',
    unidad: null,
    queEs: 'Lo que gasta sin contar la subida ni la bajada.',
  },
  calcular: ({ c = -11, a = 0, b = 20 }) => c + b - a,
  ejemplo: {
    valores: {
      c: -11,
      a: 0,
      b: 20,
    },
    desarrollo: ['−11 + 20 − 0', '9'],
  },
  limites:
    'Sirve cualquier número en cada vértice, y los caminos que ganan son los mismos. Para usar Dijkstra hace falta además que ningún tramo quede por debajo de cero.',
  cita: {
    recurso: 'mehlhorn-sanders-2007-toolbox',
    lugar: 'pp. 205 y 209',
  },
};

export default ecuacion;
