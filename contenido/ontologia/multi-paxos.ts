import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'multi-paxos',
  nombre: 'Multi-Paxos',
  ingles: 'Multi-Paxos',
  variantes: [],
  necesidad:
    'Paxos decide un valor y ya no se puede cambiar. Un servicio recibe órdenes todo el día, y dos viajes de ida y vuelta por cada una son demasiados.',
  definicion:
    'Una lista de decisiones en la que cada posición se decide con Paxos. El líder hace la primera fase una sola vez para todas las posiciones que vengan, y después cada orden cuesta solo la segunda.',
  frontera:
    'Lamport lo cuenta por encima y cada implementación rellena lo que falta a su manera, así que dos programas que dicen usarlo pueden parecerse poco.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'paxos', vinculo: 'se-implementa-con', explicacion: 'Uno por cada posición de la lista.' },
    {
      termino: 'proponente-distinguido',
      vinculo: 'presupone',
      explicacion: 'El ahorro está en que siga siendo la misma máquina durante mucho rato.',
    },
  ],
  citas: [
    { recurso: '16_pap_2001_lamport_paxos_made_simple', lugar: '§3, pp. 11-14' },
    { recurso: '16_lib_2016_aosa_500l_clustering_by_consensus', lugar: '«Multi-Paxos»' },
  ],
});
