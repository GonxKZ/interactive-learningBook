import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'confirmacion-en-dos-fases',
  nombre: 'confirmación en dos fases',
  ingles: 'two-phase commit',
  variantes: ['confirmar en dos fases', '2PC', 'two-phase commit'],
  necesidad: 'Hay que saber si todas las máquinas pueden confirmar antes de que lo haga la primera.',
  definicion:
    'Protocolo en el que un coordinador pregunta a cada participante si puede confirmar, y cuando ha oído a todos les manda lo que se ha decidido. Quien dice que sí guarda antes todo lo necesario en su disco, y ya no puede echarse atrás.',
  frontera:
    'Si el coordinador se apaga cuando todos han dicho que sí, los demás tienen que esperar a que vuelva, con los cerrojos cogidos.',
  falsosAmigos: [
    {
      palabra: 'bloqueo en dos fases',
      idioma: 'es',
      aclaracion:
        'Ese es una regla sobre cuándo se cogen y se sueltan los cerrojos de una transacción. Se parecen en el nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'confirmacion-atomica',
      vinculo: 'es-un',
      explicacion: 'Es la manera más corriente de conseguirla.',
    },
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'se-implementa-con',
      explicacion: 'El voto y la decisión se escriben en el registro antes de mandarlos.',
    },
    {
      termino: 'bloqueo-en-dos-fases',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno decide si se confirma, y el otro, quién toca cada dato mientras tanto.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2004_gray_lamport_consensus_on_transaction_commit_paxos_commit',
      lugar: '§3, pp. 7-10',
    },
    { recurso: '16_gui_2024_cmu_15445_23_distributedoltp', lugar: '§4, p. 4' },
  ],
});
