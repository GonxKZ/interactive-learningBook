import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'burbuja',
  nombre: 'burbuja',
  ingles: 'bubble',
  variantes: ['pipeline bubble', 'stall'],
  necesidad:
    'Cuando una instrucción espera, las etapas que tiene delante siguen avanzando y se quedan sin trabajo. Hay que nombrar ese hueco para poder contarlos.',
  definicion:
    'Hueco que pasa por el cauce ocupando una etapa en cada ciclo, sin hacer nada, porque la instrucción que iba ahí se ha quedado esperando o se ha anulado.',
  frontera:
    'Una burbuja cuesta un ciclo en un cauce que termina una instrucción por ciclo. En un procesador que lanza varias a la vez y fuera de orden, el hueco lo puede llenar otra instrucción y no costar nada.',
  falsosAmigos: [
    {
      palabra: 'nop',
      idioma: 'en',
      aclaracion:
        'Un `nop` es una instrucción de verdad, que el programa contiene y el procesador busca. La burbuja la mete el procesador y no está en ninguna parte del programa. El efecto en el cauce es el mismo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'segmentacion-de-instrucciones',
      vinculo: 'parte-de',
      explicacion: 'Aparecen en el cauce cuando no se puede avanzar.',
    },
  ],
  citas: [{ recurso: 'drepper-2007-memory', lugar: '§6.2.2, nota 31' }],
});
