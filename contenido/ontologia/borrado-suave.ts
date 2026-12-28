import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'borrado-suave',
  nombre: 'borrado suave',
  ingles: 'soft deletion',
  variantes: ['borrados suaves', 'soft deletion', 'soft delete'],
  necesidad:
    'La mayoría de los datos que se pierden los ha borrado alguien sin querer, o un programa con un error, y se nota días después.',
  definicion:
    'Marcar un dato como borrado, de manera que la aplicación deja de verlo, y destruirlo de verdad pasado un tiempo. Mientras tanto alguien con permiso puede traerlo de vuelta.',
  frontera:
    'No protege de lo que se escribe mal, solo de lo que se borra pasando por él. Y si la ley o el usuario piden que un dato se destruya, el plazo tiene que ser corto.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '16_lib_2016_google_sre_26_data_integrity', lugar: '«First Layer: Soft Deletion»' }],
});
