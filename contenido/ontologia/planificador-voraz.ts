import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'planificador-voraz',
  nombre: 'planificador voraz',
  ingles: 'greedy scheduler',
  variantes: ['planificadores voraces'],
  necesidad:
    'Encontrar el mejor reparto de unas tareas que dependen unas de otras es carísimo, y mientras se busca no se trabaja.',
  definicion:
    'El que nunca deja a un trabajador parado si hay algo que se pueda empezar. No mira cuál de las tareas listas conviene más.',
  frontera: 'No es el mejor reparto posible, y puede tardar casi el doble que él. Más del doble, nunca.',
  falsosAmigos: [
    {
      palabra: 'algoritmo voraz',
      idioma: 'es',
      aclaracion:
        'En general es el que elige lo que mejor pinta ahora y no se vuelve atrás. Este ni siquiera elige, coge lo que haya.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'trabajo-y-profundidad',
      vinculo: 'presupone',
      explicacion: 'Con esos dos números se acota lo que tarda.',
    },
    {
      termino: 'robo-de-trabajo',
      vinculo: 'se-distingue-de',
      explicacion: 'El voraz sabe siempre qué hay por hacer. Quien roba tiene que ir a buscarlo.',
    },
  ],
  citas: [
    { recurso: 'mit-6172-2018-lec07', lugar: 'diap. 39 a 43' },
    { recurso: 'acar-blelloch-2022-cmu15210', lugar: 'definiciones 15.6 y 15.7, p. 110 del PDF' },
  ],
});
