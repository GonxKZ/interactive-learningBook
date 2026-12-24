import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ruleta-rusa',
  nombre: 'ruleta rusa',
  ingles: 'Russian roulette',
  variantes: ['Russian roulette'],
  necesidad:
    'Un camino de luz en un cuarto cerrado no se acaba nunca, y si se le pone un tope la imagen se queda sin la luz de los rebotes que faltan.',
  definicion:
    'Acabar un camino con una probabilidad, y dividir por la de seguir la luz de los que siguen. Cada uno lleva así la parte de los que se han quedado.',
  frontera:
    'La media es la misma y el grano aumenta un poco. Conviene que siga más fácilmente el que lleva más luz.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'trazado-de-caminos',
      vinculo: 'presupone',
      explicacion: 'Decide en cuál de los rebotes se para.',
    },
  ],
  citas: [{ recurso: '15_lib_2021_marrs_shirley_wald_ray_tracing_gems_2', lugar: 'p. 225' }],
});
