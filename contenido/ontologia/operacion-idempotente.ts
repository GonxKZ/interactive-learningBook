import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'operacion-idempotente',
  nombre: 'operación idempotente',
  ingles: 'idempotent operation',
  variantes: ['idempotente', 'idempotentes', 'idempotencia'],
  necesidad:
    'No ha llegado la respuesta, y lo único que se puede hacer es volver a pedirlo sin miedo a que se haga dos veces.',
  definicion:
    'Operación que, repetida, deja las cosas igual que haciéndola una sola vez. La primera sí puede cambiar algo.',
  frontera:
    'La respuesta puede ser distinta la segunda vez, y se pueden apuntar las repeticiones en un registro. Una operación que no lo es se puede volver idempotente si cada petición lleva su propio identificador.',
  falsosAmigos: [
    {
      palabra: 'segura',
      idioma: 'es',
      aclaracion:
        'En HTTP, un método seguro solo pregunta y no pide cambiar nada. Borrar es idempotente y no es seguro.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-pura',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una función pura no cambia nada nunca. Una operación idempotente cambia algo la primera vez.',
    },
    {
      termino: 'fallo-parcial',
      vinculo: 'presupone',
      explicacion: 'Sirve para poder repetir cuando no se sabe si algo se hizo.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2020_aws_builders_library_making_retries_safe_idempotent_apis',
      lugar: 'p. 3',
    },
    { recurso: 'fielding-2022-rfc9110-http-semantics', lugar: '§9.2.2' },
  ],
});
