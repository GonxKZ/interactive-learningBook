import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paxos',
  nombre: 'Paxos',
  ingles: 'Paxos',
  variantes: ['algoritmo de Paxos'],
  necesidad:
    'Varias máquinas tienen que elegir un solo valor aunque se pierdan mensajes y se caigan algunas, y sin que nunca se elijan dos.',
  definicion:
    'Algoritmo de consenso en dos fases. En la primera, quien quiere proponer algo consigue que una mayoría le prometa no hacer caso a números más bajos y le cuente lo que ya ha aceptado. En la segunda propone, y si ya había algo aceptado tiene que proponer eso.',
  frontera:
    'Garantiza que no se eligen dos valores distintos, y no que se elija el mejor ni que se acabe eligiendo alguno. Aguanta máquinas que se caen y vuelven, y no máquinas que mienten.',
  falsosAmigos: [
    {
      palabra: 'Paxos',
      idioma: 'es',
      aclaracion:
        'En una conversación sobre sistemas suele ser Multi-Paxos, que decide una lista entera. Aquí es el que decide un solo valor.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consenso',
      vinculo: 'es-un',
      explicacion: 'Es una manera de que varias máquinas elijan lo mismo.',
    },
    {
      termino: 'imposibilidad-flp',
      vinculo: 'presupone',
      explicacion: 'No la evita. Por eso puede quedarse sin decidir si la red va mal.',
    },
    {
      termino: 'proponente-distinguido',
      vinculo: 'presupone',
      explicacion: 'Hace falta para avanzar, y no para que lo decidido sea uno solo.',
    },
  ],
  citas: [
    { recurso: '16_pap_2001_lamport_paxos_made_simple', lugar: '§2.2, pp. 5-9' },
    { recurso: '16_pap_1998_lamport_the_part_time_parliament_paxos', lugar: '§2, pp. 5-15' },
  ],
});
