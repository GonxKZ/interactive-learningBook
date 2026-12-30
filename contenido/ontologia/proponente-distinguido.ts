import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'proponente-distinguido',
  nombre: 'proponente distinguido',
  ingles: 'distinguished proposer',
  variantes: ['proponentes distinguidos', 'líder de Paxos'],
  necesidad: 'Si dos máquinas proponen a la vez se quitan el turno una a otra, y no se decide nada.',
  definicion:
    'La única máquina que propone mientras todo va bien. Las demás le pasan a ella lo que quieren y esperan.',
  frontera:
    'Puede haber dos un rato, o ninguna, y Paxos sigue sin elegir dos valores. Lo que se resiente es que se avance. Para elegirlo hacen falta plazos o azar.',
  falsosAmigos: [
    {
      palabra: 'líder',
      idioma: 'es',
      aclaracion:
        'En otros sistemas el líder decide por su cuenta y las copias le siguen. Aquí propone, y quien decide es la mayoría.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'detector-de-fallos',
      vinculo: 'se-implementa-con',
      explicacion: 'Se cambia de líder cuando el que había lleva un rato callado.',
    },
    { termino: 'paxos', vinculo: 'parte-de', explicacion: 'Es la pieza que hace que acabe.' },
  ],
  citas: [
    { recurso: '16_pap_2001_lamport_paxos_made_simple', lugar: '§2.4, p. 10' },
    { recurso: '16_pap_1998_lamport_the_part_time_parliament_paxos', lugar: '§2.4, pp. 14-15' },
  ],
});
