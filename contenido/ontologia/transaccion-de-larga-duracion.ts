import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transaccion-de-larga-duracion',
  nombre: 'transacción de larga duración',
  ingles: 'long lived transaction',
  variantes: ['transacción larga', 'transacciones largas', 'LLT'],
  necesidad: 'Una reserva espera a que el cliente se decida, y mientras tanto nadie puede tocar ese vuelo.',
  definicion:
    'Transacción que tarda mucho más que las demás, a veces horas o días, porque toca muchos datos, calcula mucho o espera a una persona.',
  frontera: 'Que tarde no es lo malo. Lo malo es que tiene cogidos los cerrojos todo ese tiempo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transaccion',
      vinculo: 'es-un',
      explicacion: 'Cumple lo mismo que las cortas, y por eso molesta tanto.',
    },
    {
      termino: 'saga',
      vinculo: 'alternativa-a',
      explicacion: 'La misma tarea, partida en transacciones cortas.',
    },
  ],
  citas: [{ recurso: '16_pap_1987_garcia_molina_salem_sagas_sigmod', lugar: '§1, p. 1' }],
});
