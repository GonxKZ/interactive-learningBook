import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-fallo-de-una-media',
  titulo: 'Lo que falla la media de unos cuantos intentos',
  tex: 'f = \\frac{s}{\\sqrt{N}}',
  seLee: 'El fallo es lo que se aparta un intento, partido por la raíz del número de intentos.',
  simbolos: [
    {
      id: 's',
      tex: 's',
      nombre: 'lo que se aparta uno',
      seLee: 'ese',
      queEs:
        'Lo que suele apartarse un solo intento de lo que se busca, comparado con lo que se busca. En la primera imagen del capítulo es un 500 %.',
      unidad: ['%', '%'],
      minimo: 1,
      maximo: 10000,
      paso: 1,
      inicial: 500,
      escala: 'logaritmica',
    },
    {
      id: 'N',
      tex: 'N',
      nombre: 'intentos',
      seLee: 'ene',
      queEs: 'Cuántos se promedian. Con cuatro veces más, el fallo se queda en la mitad.',
      unidad: null,
      minimo: 1,
      maximo: 1000000,
      paso: 1,
      inicial: 1,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'f',
    nombre: 'fallo de la media',
    seLee: 'efe',
    unidad: ['%', '%'],
    queEs: 'Lo que suele apartarse la media. Unas veces será menos, y de vez en cuando el doble.',
    escala: 'logaritmica',
  },
  calcular: ({ s = 500, N = 1 }) => s / Math.sqrt(N),
  ejemplo: {
    valores: { s: 500, N: 1024 },
    desarrollo: ['500 % / √1024', '500 % / 32', '15,6 %'],
  },
  limites:
    'Los intentos tienen que ser independientes. Con uno en cada casilla baja más deprisa, y si de vez en cuando sale un número enorme baja más despacio de lo que dice, porque $s$ no se conoce bien hasta que ha salido unas cuantas veces.',
  cita: {
    recurso: '15_lib_2025_shirley_black_hollasch_ray_tracing_the_rest_of_your_life',
    lugar: '§ A Simple Monte Carlo Program',
  },
};

export default ecuacion;
