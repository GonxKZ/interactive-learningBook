import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-viajes-del-bucle',
  titulo: 'Lo que cruza el tubo al sumar una lista',
  tex: 'V = v \\cdot n + 4',
  seLee:
    'Los viajes son los de una vuelta, multiplicados por los números que haya, más los cuatro de darse cuenta de que la lista ha acabado y pararse.',
  simbolos: [
    {
      id: 'vuelta',
      tex: 'v',
      nombre: 'viajes por vuelta',
      seLee: 'uve pequeña',
      queEs:
        'Las palabras que cruzan en una vuelta del bucle, órdenes y datos. Con el programa que se reescribe son 14.',
      unidad: ['viaje', 'viajes'],
      minimo: 2,
      maximo: 20,
      paso: 1,
      inicial: 14,
      escala: 'lineal',
    },
    {
      id: 'numeros',
      tex: 'n',
      nombre: 'números de la lista',
      seLee: 'ene',
      queEs: 'Cuántos números hay que sumar.',
      unidad: ['número', 'números'],
      minimo: 0,
      maximo: 1000,
      paso: 1,
      inicial: 5,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'V',
    nombre: 'viajes',
    seLee: 'uve',
    unidad: ['viaje', 'viajes'],
    queEs:
      'Todas las palabras que pasan entre el procesador y la memoria desde que arranca hasta que se para.',
  },
  calcular: ({ vuelta = 0, numeros = 0 }) => vuelta * numeros + 4,
  ejemplo: {
    valores: { vuelta: 14, numeros: 5 },
    desarrollo: ['14 · 5 + 4', '74 viajes'],
  },
  limites:
    'Vale para los dos bucles de este capítulo, el que cambia su propia orden y el del registro índice, que al acabar leen el cero final (dos viajes), saltan (uno) y se paran (uno). La suma sin bucle gasta uno menos, 13 con cinco números. Con listas largas hace falta una memoria mayor que la de esta máquina, que solo tiene dieciséis celdas. No dice cuánto tardan los viajes. En un ordenador de verdad, unos cuestan cien veces más que otros.',
  cita: { recurso: '05-1978-backus-liberated-from-von-neumann-style', lugar: '§3, p. 615 y 616' },
};

export default ecuacion;
