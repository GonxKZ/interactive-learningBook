import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'operacion-tentativa',
  nombre: 'operación tentativa',
  ingles: 'tentative operation',
  variantes: ['reserva provisional'],
  necesidad: 'El almacén tiene que decir si queda un artículo antes de saber si se va a comprar.',
  definicion:
    'Petición que compromete a quien la acepta y deja a quien la hizo el derecho a cancelarla. Acaba confirmada o cancelada.',
  frontera:
    'Mientras dura, quien la aceptó no sabe cómo va a acabar. Si lleva un plazo, se cancela sola cuando vence.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transaccion-compensatoria',
      vinculo: 'se-distingue-de',
      explicacion:
        'La compensación llega después de algo que se daba por hecho. Aquí se sabe desde el principio que se puede cancelar.',
    },
    { termino: 'saga', vinculo: 'parte-de', explicacion: 'Los pasos de antes del pivote suelen ser así.' },
  ],
  citas: [{ recurso: '16_pap_2007_helland_life_beyond_distributed_transactions_cidr', lugar: '§6, p. 9' }],
});
