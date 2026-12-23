import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paxos-commit',
  nombre: 'Paxos Commit',
  ingles: 'Paxos Commit',
  variantes: ['Paxos Commit'],
  necesidad:
    'En la confirmación en dos fases lo que se ha decidido está en un solo disco, y si esa máquina se apaga no lo sabe nadie.',
  definicion:
    'Protocolo de confirmación en el que el voto de cada participante se elige con Paxos entre 2F + 1 máquinas. Si F de ellas se apagan, otra puede averiguar los votos y terminar.',
  frontera:
    'Aguanta que se apague quien coordina. Si quien falta es un participante que no había votado, la transacción se aborta. Y manda más mensajes.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'confirmacion-atomica',
      vinculo: 'es-un',
      explicacion: 'La consigue sin depender de una sola máquina.',
    },
    {
      termino: 'paxos',
      vinculo: 'se-implementa-con',
      explicacion: 'Hay una elección por cada participante, todas con los mismos aceptadores.',
    },
    {
      termino: 'confirmacion-en-dos-fases',
      vinculo: 'alternativa-a',
      explicacion: 'Con F igual a cero son el mismo protocolo.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2004_gray_lamport_consensus_on_transaction_commit_paxos_commit',
      lugar: '§4.2, pp. 13-15',
    },
  ],
});
