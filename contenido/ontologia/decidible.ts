import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'decidible',
  nombre: 'decidible',
  ingles: 'decidable',
  variantes: ['decidable', 'indecidible', 'undecidable', 'semidecidible', 'semi-decidable'],
  necesidad:
    'De unas preguntas se puede obtener siempre la respuesta con un programa, de otras solo cuando es que sí, y de otras ni eso. Hace falta poder decir de cuáles se está hablando.',
  definicion:
    'Se dice de una pregunta de sí o no para la que existe un programa que, con cualquier dato que se le dé, termina y da la respuesta correcta. Es semidecidible si el programa solo promete terminar cuando la respuesta es sí.',
  frontera:
    'Es una propiedad de la pregunta entera, con todos sus casos. Un caso suelto siempre tiene un programa que lo acierta, el que contesta sí o el que contesta no, aunque no sepamos cuál de los dos es.',
  falsosAmigos: [
    {
      palabra: 'decidible',
      idioma: 'es',
      aclaracion:
        'Decidible no quiere decir que se tarde poco. Hay problemas decidibles que ningún ordenador acabaría de resolver a tiempo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'algoritmo',
      vinculo: 'presupone',
      explicacion: 'Lo que se pregunta es si existe un algoritmo que termine siempre.',
    },
  ],
  citas: [
    { recurso: 'erickson-2018-undecidable', lugar: '§7.1, pp. 1 y 2' },
    { recurso: 'erickson-2018-undecidable', lugar: '§7.3, lema 5, p. 3' },
  ],
});
