import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'maquina-de-estados-replicada',
  nombre: 'máquina de estados replicada',
  ingles: 'replicated state machine',
  variantes: ['máquinas de estados replicadas', 'RSM'],
  necesidad:
    'Un servicio no puede depender de una sola máquina, y varias copias que atienden cada una por su lado acaban con datos distintos.',
  definicion:
    'Servicio con varias copias que empiezan iguales y aplican las mismas órdenes en el mismo orden. Como lo que hace cada orden depende solo del estado y de la orden, todas están siempre igual.',
  frontera:
    'No dice cómo se consigue que todas reciban la misma lista. Eso lo tiene que dar un consenso. Y deja de valer si una orden mira el reloj, tira un dado o depende de algo que cada copia ve distinto.',
  falsosAmigos: [
    {
      palabra: 'máquina de estados',
      idioma: 'es',
      aclaracion:
        'No hace falta que tenga unos pocos estados con nombre. El estado puede ser una base de datos entera.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'multi-paxos',
      vinculo: 'se-implementa-con',
      explicacion: 'Decide cuál es la orden de cada posición de la lista.',
    },
    {
      termino: 'difusion-de-orden-total',
      vinculo: 'presupone',
      explicacion: 'Es lo que le hace falta, que a todas les lleguen las mismas órdenes en la misma fila.',
    },
  ],
  citas: [
    { recurso: '16_pap_2001_lamport_paxos_made_simple', lugar: '§3, p. 11' },
    {
      recurso: '16_lib_2016_google_sre_23_managing_critical_state_consensus',
      lugar: '«Reliable Replicated State Machines»',
    },
  ],
});
