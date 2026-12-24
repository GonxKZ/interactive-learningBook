import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-retirados-sin-liberar',
  titulo: 'Lo que puede quedar sin liberar con punteros de peligro',
  tex: 'S = N \\cdot (r \\cdot N \\cdot K)',
  seLee:
    'Lo que queda sin liberar es, como mucho, una lista por hilo, y cada lista llega a erre veces el número de anuncios que hay entre todos.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'hilos',
      seLee: 'ene',
      queEs: 'Los que leen y retiran. Cada uno lleva su lista de retirados.',
      unidad: null,
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
    {
      id: 'K',
      tex: 'K',
      nombre: 'anuncios por hilo',
      seLee: 'ca',
      queEs:
        'Los punteros de peligro que tiene cada uno. Para leer los precios basta con uno, y para recorrer una lista enlazada hacen falta más.',
      unidad: null,
      minimo: 1,
      maximo: 8,
      paso: 1,
      inicial: 1,
      escala: 'lineal',
    },
    {
      id: 'r',
      tex: 'r',
      nombre: 'cuánto se espera para repasar',
      seLee: 'erre',
      queEs:
        'Cuántas veces el número de anuncios se deja crecer la lista. Con un 2, a cada repaso se libera por lo menos la mitad. Con un 10 se repasa menos veces y se guarda más.',
      unidad: null,
      minimo: 2,
      maximo: 10,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'S',
    nombre: 'objetos sin liberar',
    seLee: 'ese',
    unidad: 'objetos',
    queEs: 'Los retirados que puede haber a la vez en todo el programa, en el peor momento.',
    escala: 'logaritmica',
  },
  calcular: ({ N = 8, K = 1, r = 2 }) => N * (r * N * K),
  ejemplo: {
    valores: { N: 8, K: 1, r: 2 },
    desarrollo: [
      'Entre todos hay 8 · 1 = 8 anuncios.',
      'Cada lista se repasa al llegar a 2 · 8 = 16.',
      'Hay 8 listas, y 8 · 16 = 128.',
    ],
  },
  limites:
    'Crece con el cuadrado de los hilos, porque con más hilos hay más listas y cada una es más larga. Cuenta objetos, así que para saber la memoria hay que multiplicar por lo que ocupe cada uno. Y vale para el reparto de este capítulo, con una lista por hilo que se repasa al llegar a un número fijo. La norma solo pide que haya un tope, y deja que cada biblioteca ponga el suyo.',
  cita: { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.11.3.1, párr. 7' },
};

export default ecuacion;
