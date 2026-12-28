import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'confirmacion-atomica',
  nombre: 'confirmación atómica',
  ingles: 'atomic commit',
  variantes: ['confirmación atómica', 'confirmaciones atómicas', 'atomic commitment'],
  necesidad:
    'Si cada máquina confirma por su cuenta la parte que le toca, basta con que una diga que no para que la transacción quede hecha a medias.',
  definicion:
    'Problema de que todas las máquinas que participan en una transacción acaben igual, todas confirmando o todas abortando, y de que ninguna cambie de idea después.',
  frontera:
    'Hace falta el sí de todas. En eso se diferencia del consenso, que tira adelante con una mayoría y con lo que haya propuesto cualquiera.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transaccion',
      vinculo: 'parte-de',
      explicacion: 'Es su último paso cuando los datos están en varias máquinas.',
    },
    {
      termino: 'consenso',
      vinculo: 'se-distingue-de',
      explicacion: 'En el consenso vale con una mayoría, y aquí uno solo puede impedirlo.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2004_gray_lamport_consensus_on_transaction_commit_paxos_commit',
      lugar: '§2, pp. 5-7',
    },
  ],
});
