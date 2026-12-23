import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-amdahl',
  titulo: 'Cuánto se gana al repartir el trabajo',
  tex: 'A = \\frac{1}{(1 - f) + \\frac{f}{n}}',
  seLee:
    'La aceleración es uno partido por la parte que no se reparte más la parte que se reparte entre ene procesadores.',
  simbolos: [
    {
      id: 'f',
      tex: 'f',
      nombre: 'parte que se reparte',
      seLee: 'efe',
      queEs: 'Qué parte del tiempo se podría hacer a la vez. Con 0,9, nueve de cada diez segundos.',
      unidad: null,
      minimo: 0,
      maximo: 1,
      paso: 0.01,
      inicial: 0.9,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'procesadores',
      seLee: 'ene',
      queEs: 'Entre cuántos se reparte esa parte. La otra la hace siempre uno solo.',
      unidad: null,
      minimo: 1,
      maximo: 1024,
      paso: 1,
      inicial: 9,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'A',
    nombre: 'aceleración',
    seLee: 'a',
    unidad: null,
    queEs: 'Cuántas veces más rápido acaba el programa entero.',
  },
  calcular: ({ f = 0, n = 1 }) => 1 / (1 - f + f / n),
  ejemplo: {
    valores: { f: 0.9, n: 9 },
    desarrollo: ['1 − 0,9 = 0,1', '0,9 / 9 = 0,1', '0,1 + 0,1 = 0,2', '1 / 0,2 = 5'],
  },
  limites:
    'Supone que el trabajo mide siempre lo mismo y que repartirlo no cuesta nada. Con más procesadores se suelen atacar problemas más grandes, y entonces la parte que se reparte también crece.',
  cita: { recurso: 'hill-marty-2008-amdahl-multicore', lugar: 'p. 34, recuadro «Amdahl’s Law»' },
};

export default ecuacion;
