import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'evaluacion-sin-secuenciar',
  nombre: 'evaluación sin secuenciar',
  ingles: 'unsequenced evaluation',
  variantes: ['sin secuenciar', 'indeterminadamente secuenciado', 'evaluaciones sin secuenciar'],
  necesidad:
    'En `++i + ++i` nadie dice cuál de los dos incrementos va antes. Tampoco se dice que tengan que ir uno detrás de otro.',
  definicion:
    'La que no está [[secuenciado-antes|secuenciada]] ni antes ni después que otra. Las dos pueden mezclarse, y si ambas tocan el mismo objeto y alguna lo cambia, el comportamiento es indefinido.',
  frontera:
    'No hay que confundirla con la que va antes o después sin que se sepa cuál, la *indeterminadamente secuenciada*. Es lo que pasa entre los argumentos de una llamada, y ahí hay dos resultados posibles y ninguno es indefinido.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'secuenciado-antes',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que hay cuando esa relación falta en los dos sentidos.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.9.1, párrs. 8 y 10' }],
});
