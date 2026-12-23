import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tunelizado',
  nombre: 'tunelizado',
  ingles: 'tunneling',
  variantes: ['tunneling', 'atravesar paredes'],
  necesidad:
    'Una bala recorre quince metros en un paso de 1/60 de segundo, y una pared mide veinte centímetros.',
  definicion:
    'Fallo de una simulación a pasos en el que un cuerpo rápido está a un lado de otro en un paso y al otro lado en el siguiente, sin que en ninguno de los dos se toquen.',
  frontera:
    'No es un error de redondeo ni se arregla con más decimales. La prueba de cada instante es correcta, y lo que falla es que entre dos instantes no se mira.',
  falsosAmigos: [
    {
      palabra: 'tunneling',
      idioma: 'en',
      aclaracion:
        'En física cuántica es atravesar una barrera sin energía para saltarla. Aquí no hay nada cuántico, y en redes es meter un protocolo dentro de otro.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tiempo-de-impacto',
      vinculo: 'se-distingue-de',
      explicacion: 'El tiempo de impacto es uno de sus remedios.',
    },
  ],
  citas: [{ recurso: '15_pap_2013_catto_continuous_collision_gdc', lugar: 'pp. 2–10' }],
});
