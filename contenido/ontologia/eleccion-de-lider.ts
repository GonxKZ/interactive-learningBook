import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'eleccion-de-lider',
  nombre: 'elección de líder',
  ingles: 'leader election',
  variantes: ['elegir líder', 'elecciones de Raft', 'leader elections'],
  necesidad:
    'Un grupo donde manda uno solo se para cuando ese uno se apaga. Los demás tienen que poner a otro sin ponerse a dos.',
  definicion:
    'La votación con la que un grupo de máquinas decide quién manda a partir de ahora. En Raft se presenta quien lleva un rato sin oír al líder, cada máquina vota una vez por mandato y gana quien reúne más de la mitad.',
  frontera:
    'Que gane alguien no quiere decir que el anterior se haya enterado. Durante un rato puede haber dos que creen mandar, cada uno en su mandato, y solo uno consigue confirmar algo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mandato',
      vinculo: 'presupone',
      explicacion: 'El voto se da para un mandato, y no para siempre.',
    },
    {
      termino: 'restriccion-de-eleccion',
      vinculo: 'presupone',
      explicacion: 'No todos los que se presentan pueden ganar.',
    },
  ],
  citas: [{ recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar: '§5.2, pp. 5-6' }],
});
