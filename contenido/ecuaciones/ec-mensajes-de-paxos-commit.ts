import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-mensajes-de-paxos-commit',
  titulo: 'Los mensajes que cruzan la red en cada transacción',
  tex: 'M = N \\cdot (F + 3) - 3',
  seLee:
    'Los mensajes son el número de participantes por las averías que se aguantan más tres, y al resultado se le quitan tres.',
  simbolos: [
    {
      id: 'participantes',
      tex: 'N',
      nombre: 'los participantes',
      seLee: 'ene',
      queEs: 'Las máquinas que tienen datos de la transacción. Una de ellas además coordina.',
      unidad: ['participante', 'participantes'],
      minimo: 2,
      maximo: 100,
      paso: 1,
      inicial: 5,
      escala: 'lineal',
    },
    {
      id: 'averias',
      tex: 'F',
      nombre: 'las averías que se aguantan',
      seLee: 'efe',
      queEs: 'Cuántas de las máquinas que guardan los votos se pueden apagar sin que se pare nada.',
      unidad: ['avería', 'averías'],
      minimo: 0,
      maximo: 5,
      paso: 1,
      inicial: 1,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'los mensajes',
    seLee: 'eme',
    unidad: ['mensaje', 'mensajes'],
    queEs: 'Solo los que van de una máquina a otra, cuando no falla nada.',
    escala: 'lineal',
  },
  calcular: ({ participantes = 5, averias = 1 }) => participantes * (averias + 3) - 3,
  ejemplo: {
    valores: { participantes: 5, averias: 1 },
    desarrollo: [
      'Una avería más tres son cuatro.',
      'Cinco participantes por cuatro son veinte.',
      'Menos tres, 17 mensajes. Con F igual a cero saldrían los 12 de la confirmación en dos fases.',
    ],
  },
  limites:
    'Vale si las máquinas que guardan los votos son también participantes, y si se manda cada voto solo a las F + 1 que hacen falta cuando no hay averías. No dice nada de lo que tarda, porque muchos de esos mensajes salen a la vez.',
  cita: {
    recurso: '16_pap_2004_gray_lamport_consensus_on_transaction_commit_paxos_commit',
    lugar: '§4.3, p. 16, y figura 4, p. 18',
  },
};

export default ecuacion;
