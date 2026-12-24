import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ecuacion-de-render',
  nombre: 'ecuación de render',
  ingles: 'rendering equation',
  variantes: ['rendering equation', 'ecuación de Kajiya'],
  necesidad:
    'Cada programa de dibujo tenía su truco para las sombras, otro para los espejos y otro para la luz que rebota, y no había manera de decir cuál se equivocaba menos.',
  definicion:
    'La luz que sale de un punto hacia los ojos es la que el punto emite más la que le llega desde cada dirección, multiplicada por lo que el material manda hacia los ojos y por el coseno del ángulo con el que llega.',
  frontera:
    'Lo que llega a un punto es lo que sale de otros, así que la incógnita está a los dos lados. Es óptica de rayos, y no sabe nada de ondas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'brdf',
      vinculo: 'presupone',
      explicacion: 'Es la parte de la ecuación que pone el material.',
    },
  ],
  citas: [{ recurso: '15_pap_1986_kajiya_the_rendering_equation_siggraph', lugar: 'p. 143' }],
});
