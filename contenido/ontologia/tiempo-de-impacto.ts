import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tiempo-de-impacto',
  nombre: 'tiempo de impacto',
  ingles: 'time of impact',
  variantes: ['tiempos de impacto', 'TOI', 'time of impact'],
  necesidad:
    'Si una pelota ha cruzado el suelo entre dos pasos, no basta con saber que lo ha cruzado. Hay que saber cuándo, para ponerla allí.',
  definicion:
    'Primer instante, dentro de un paso, en el que dos cuerpos que se mueven empiezan a tocarse. Se busca como el punto donde la separación entre ellos pasa por cero.',
  frontera:
    'Dice cuándo, y no qué hacer después. Parar el cuerpo ahí le quita tiempo, y simular el resto del paso cuesta más cuantos más choques haya.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'algoritmo-gjk',
      vinculo: 'se-implementa-con',
      explicacion: 'La distancia entre las formas en cada instante sale de él.',
    },
  ],
  citas: [{ recurso: '15_pap_2013_catto_continuous_collision_gdc', lugar: 'pp. 8–9, 11 y 16' }],
});
