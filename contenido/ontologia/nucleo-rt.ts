import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nucleo-rt',
  nombre: 'núcleo de trazado de rayos',
  ingles: 'ray tracing core',
  variantes: ['núcleos de trazado de rayos', 'núcleo RT', 'núcleos RT', 'RT core', 'RT cores'],
  necesidad:
    'Recorrer un árbol de cajas son siempre las mismas cuentas, y buena parte del tiempo los hilos de una GPU están esperándose unos a otros.',
  definicion:
    'Circuito de la tarjeta que recibe un rayo, baja por el árbol, lo prueba con los triángulos y devuelve el más cercano.',
  frontera:
    'No da color ni decide adónde va el rayo siguiente. Eso sigue siendo un programa que corre en los hilos de siempre.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estructura-de-dos-niveles',
      vinculo: 'presupone',
      explicacion: 'Es lo que recorre, en un formato que solo conoce el controlador.',
    },
    {
      termino: 'simt',
      vinculo: 'se-distingue-de',
      explicacion: 'Los hilos de un warp van a la vez. En el circuito cada rayo sigue su camino.',
    },
  ],
  citas: [{ recurso: '15_lib_2019_haines_akenine_moller_ray_tracing_gems_1', lugar: 'pp. 17 y 19' }],
});
