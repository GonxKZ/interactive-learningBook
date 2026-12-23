import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consenso-conjunto',
  nombre: 'consenso conjunto',
  ingles: 'joint consensus',
  variantes: ['joint consensus'],
  necesidad:
    'Al cambiar qué máquinas forman el grupo, unas cuentan los votos con la lista vieja y otras con la nueva, y podrían ganar dos a la vez.',
  definicion:
    'Etapa intermedia al cambiar las máquinas de un grupo de Raft. Mientras dura, para decidir algo hace falta más de la mitad de la lista vieja y más de la mitad de la nueva, contadas por separado.',
  frontera:
    'No es la mayoría de las dos listas juntas. Con tres máquinas viejas y dos nuevas, tres votos de cinco no bastan si solo hay uno de las viejas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-replicado',
      vinculo: 'presupone',
      explicacion: 'Las listas se cambian con entradas del registro, como cualquier otra orden.',
    },
  ],
  citas: [{ recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar: '§6, pp. 10-11' }],
});
