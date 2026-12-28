import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'trazado-de-caminos',
  nombre: 'trazado de caminos',
  ingles: 'path tracing',
  variantes: ['trazador de caminos', 'trazadores de caminos', 'path tracer', 'path tracing'],
  necesidad:
    'La luz que sale de una pared depende de la que le llega de todas las demás, y esas dependen de ella. Seguir todos los rebotes no se acaba nunca.',
  definicion:
    'Manera de calcular una imagen siguiendo caminos al azar, del ojo a las lámparas. En cada choque se elige una sola dirección, y el color de un punto es la media de muchos caminos.',
  frontera:
    'Con pocos caminos la imagen sale con grano, y para quitarle la mitad hacen falta cuatro veces más. Es óptica de rayos, así que no salen los colores de una pompa de jabón.',
  falsosAmigos: [
    {
      palabra: 'ray tracing',
      idioma: 'en',
      aclaracion:
        'Es trazar rayos, para lo que sea. Un juego puede trazarlos solo para las sombras, y eso no es trazado de caminos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'integracion-de-monte-carlo',
      vinculo: 'presupone',
      explicacion: 'Cada camino es un intento, y la imagen es la media de todos.',
    },
    {
      termino: 'ecuacion-de-render',
      vinculo: 'presupone',
      explicacion: 'Es la suma que se estima.',
    },
    {
      termino: 'rayo',
      vinculo: 'se-implementa-con',
      explicacion: 'Un camino son rayos, cada uno desde donde ha dado el anterior.',
    },
  ],
  citas: [
    { recurso: '15_pap_1986_kajiya_the_rendering_equation_siggraph', lugar: 'pp. 148 y 149' },
    { recurso: '15_lib_2023_pharr_jakob_humphreys_pbrt4_system_overview', lugar: '§ 1.3.6' },
  ],
});
