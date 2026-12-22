import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-periodo-del-cauce',
  titulo: 'El periodo de un cauce partido en trozos iguales',
  tex: 'T = \\frac{t}{k} + r',
  seLee:
    'El periodo del reloj es el trabajo de una instrucción repartido entre las etapas, más lo que cuesta cargar un registro.',
  simbolos: [
    {
      id: 't',
      tex: 't',
      nombre: 'trabajo de una instrucción',
      seLee: 'te',
      queEs:
        'Lo que tarda la señal en atravesar toda la lógica que necesita una instrucción, sin contar registros.',
      unidad: 'ps',
      minimo: 200,
      maximo: 2000,
      paso: 50,
      inicial: 950,
      escala: 'lineal',
    },
    {
      id: 'k',
      tex: 'k',
      nombre: 'etapas',
      seLee: 'ka',
      queEs: 'En cuántos trozos iguales se ha partido ese trabajo.',
      unidad: null,
      minimo: 1,
      maximo: 60,
      paso: 1,
      inicial: 5,
      escala: 'lineal',
    },
    {
      id: 'r',
      tex: 'r',
      nombre: 'coste del registro',
      seLee: 'erre',
      queEs: 'Lo que se pierde en cada etapa guardando el resultado para la siguiente.',
      unidad: 'ps',
      minimo: 0,
      maximo: 100,
      paso: 5,
      inicial: 30,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'periodo del reloj',
    seLee: 'te mayúscula',
    unidad: 'ps',
    queEs: 'Lo que dura un ciclo. Mil dividido entre los picosegundos da la frecuencia en gigahercios.',
  },
  calcular: ({ t = 950, k = 5, r = 30 }) => t / k + r,
  ejemplo: {
    valores: { t: 950, k: 5, r: 30 },
    desarrollo: ['950 / 5 + 30', '190 + 30', '220'],
  },
  limites:
    'Supone que el trabajo se puede cortar en trozos iguales, y no siempre se deja. Con etapas desiguales, el primer término es el de la más lenta. Tampoco dice nada de las burbujas, que crecen con el número de etapas.',
  cita: { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, p. 39' },
};

export default ecuacion;
