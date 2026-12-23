import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-comparaciones-necesarias',
  titulo: 'Las preguntas que hacen falta',
  tex: 'C = \\log_2 n!',
  seLee: 'Las comparaciones son el logaritmo en base dos de ene factorial.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'elementos',
      seLee: 'ene',
      queEs: 'Los que hay que ordenar, todos distintos.',
      unidad: null,
      minimo: 2,
      maximo: 1000000,
      paso: 1,
      inicial: 9,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'comparaciones',
    seLee: 'ce',
    unidad: null,
    queEs: 'Con menos que estas, redondeadas hacia arriba, hay alguna lista que no queda ordenada.',
  },
  calcular: ({ n = 9 }) => {
    let suma = 0;
    for (let i = 2; i <= n; i += 1) suma += Math.log2(i);
    return suma;
  },
  ejemplo: {
    valores: {
      n: 9,
    },
    desarrollo: ['log₂(9!)', 'log₂(362 880)', '18,47'],
  },
  limites:
    'Vale para quien solo compara de dos en dos. Es un mínimo para el peor de los casos, y ningún algoritmo está obligado a llegar a él.',
  cita: {
    recurso: 'dpv-2006-ch02',
    lugar: 'p. 63',
  },
};

export default ecuacion;
