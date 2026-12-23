import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'restriccion-de-eleccion',
  nombre: 'restricción de elección',
  ingles: 'election restriction',
  variantes: ['restricción de la elección', 'election restrictions'],
  necesidad:
    'Si pudiera ganar cualquiera, podría mandar alguien a quien le falta una orden que ya se dio por hecha, y la borraría de los demás.',
  definicion:
    'Regla de Raft por la que una máquina no vota a quien tiene el registro menos al día que ella. Se comparan los mandatos de la última entrada, y si son iguales gana el más largo.',
  frontera:
    'El registro más largo no es el más al día. Puede estar lleno de entradas viejas que nunca se confirmaron.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'eleccion-de-lider',
      vinculo: 'parte-de',
      explicacion: 'Es lo que mira cada una antes de dar el voto.',
    },
  ],
  citas: [{ recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar: '§5.4.1, p. 8' }],
});
