import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'repetir-la-historia',
  nombre: 'repetir la historia',
  ingles: 'repeating history',
  variantes: [],
  necesidad:
    'Al arrancar después de un corte parece un desperdicio rehacer cambios de transacciones que hay que deshacer enseguida. Si se saltan, los números de secuencia de las páginas dejan de decir la verdad.',
  definicion:
    'Rehacer todos los cambios que falten, también los de las transacciones que no confirmaron, hasta dejar la base de datos como estaba en el instante del corte. Solo entonces se deshace.',
  frontera:
    'Hace falta cuando dos transacciones pueden tener a la vez cambios sin confirmar en la misma página. Si se cierran páginas enteras se puede rehacer solo lo confirmado, y hay bases de datos que lo hacen.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'deshacer-y-rehacer', vinculo: 'es-un', explicacion: 'Es una manera de rehacer.' },
    {
      termino: 'registro-de-compensacion',
      vinculo: 'presupone',
      explicacion: 'Los cambios que ya se habían deshecho también son historia, y se repiten.',
    },
  ],
  citas: [
    { recurso: '16_pap_1992_mohan_aries_wal_transaction_recovery', lugar: '§3, p. 18, y §10.1, pp. 44-46' },
  ],
});
