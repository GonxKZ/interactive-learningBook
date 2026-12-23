import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consistencia-eventual',
  nombre: 'consistencia eventual',
  ingles: 'eventual consistency',
  variantes: ['eventualmente consistente', 'consistencia eventual fuerte'],
  necesidad:
    'Se quiere que cada copia conteste sin esperar a las otras, y que aun así no se queden distintas para siempre.',
  definicion:
    'Promesa de que, si se deja de escribir, todas las copias acaban teniendo lo mismo. En su versión fuerte, dos copias que han recibido los mismos cambios ya están iguales.',
  frontera:
    'No dice cuándo, ni qué se lee hasta entonces, ni qué cambio gana si hay dos a la vez. Hay que preguntarlo.',
  falsosAmigos: [
    {
      palabra: 'eventual',
      idioma: 'es',
      aclaracion:
        'En español es algo que puede pasar o no. En inglés, *eventually* es «al final», y es lo que se promete.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-causal',
      vinculo: 'se-distingue-de',
      explicacion: 'La causal dice en qué orden se ven las cosas, y esta, cómo acaban.',
    },
    {
      termino: 'teorema-cap',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una de las promesas que se pueden seguir cumpliendo durante un corte.',
    },
  ],
  citas: [
    { recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§7.3, p. 77' },
    { recurso: '16_lib_2013_takada_distributed_systems_for_fun_and_profit', lugar: '«Eventual consistency»' },
  ],
});
