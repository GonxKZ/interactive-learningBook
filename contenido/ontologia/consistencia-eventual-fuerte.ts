import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consistencia-eventual-fuerte',
  nombre: 'consistencia eventual fuerte',
  ingles: 'strong eventual consistency',
  variantes: ['eventual fuerte', 'strong eventual consistency'],
  necesidad:
    'Con la eventual, dos copias que se lo han contado todo pueden seguir distintas hasta que alguien arregle el conflicto.',
  definicion:
    'Promesa con dos partes. Todo cambio acaba llegando a todas las copias que funcionan, y dos copias que han recibido los mismos cambios están iguales, aunque les llegaran en distinto orden.',
  frontera:
    'No dice cuánto tarda en llegar un cambio, ni qué se lee mientras. Tampoco que el valor final sea el que esperaba quien escribió.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-eventual',
      vinculo: 'es-un',
      explicacion: 'Añade que con los mismos cambios ya estén iguales, sin esperar a nada.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
      lugar: '§7.3, p. 77',
    },
  ],
});
