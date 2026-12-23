import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lista-de-preferencia',
  nombre: 'lista de preferencia',
  ingles: 'preference list',
  variantes: ['listas de preferencia', 'preference list'],
  necesidad:
    'De cada dato se guardan varias copias, y todas las máquinas tienen que saber dónde sin preguntarlo.',
  definicion:
    'Las máquinas que deben guardar una clave, en orden. Son las primeras distintas que hay en el círculo a partir de ella.',
  frontera: 'Lleva más máquinas de las que copias se quieren, para tener a quién acudir cuando falla alguna.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'hashing-consistente', vinculo: 'presupone', explicacion: 'Sale de recorrer el círculo.' },
    {
      termino: 'quorum',
      vinculo: 'se-distingue-de',
      explicacion: 'La lista dice a quién se escribe. El quórum, cuántas respuestas se esperan.',
    },
  ],
  citas: [{ recurso: '16_pap_2007_decandia_dynamo_amazon_sosp', lugar: '§4.3, p. 6' }],
});
