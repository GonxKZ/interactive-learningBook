import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'protocolo-de-rumores',
  nombre: 'protocolo de rumores',
  ingles: 'gossip protocol',
  variantes: ['protocolos de rumores', 'rumor', 'rumores', 'gossip', 'epidemic protocol'],
  necesidad: 'Hay que contar un cambio a mil máquinas, y si lo cuenta una sola todo depende de ella.',
  definicion:
    'Manera de propagar una noticia en la que cada máquina se la cuenta de vez en cuando a otra elegida al azar.',
  frontera:
    'No hay un momento en el que alguien sepa que ya se han enterado todas. Mientras corre, unas saben el cambio y otras no.',
  falsosAmigos: [
    {
      palabra: 'rumor',
      idioma: 'es',
      aclaracion:
        'El de la calle se deforma al contarlo. Aquí se copia igual, y si llegan dos versiones se queda la más nueva.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-eventual',
      vinculo: 'presupone',
      explicacion: 'Lo que se comparte así acaba siendo igual en todas, sin decir cuándo.',
    },
  ],
  citas: [
    { recurso: '16_pap_2007_decandia_dynamo_amazon_sosp', lugar: '§4.8.1, p. 8' },
    { recurso: '16_lib_2011_aosa_v1_riak', lugar: '§ 15.6. Replication and Communication in Riak' },
  ],
});
