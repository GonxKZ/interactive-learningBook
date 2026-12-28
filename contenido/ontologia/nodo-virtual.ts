import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nodo-virtual',
  nombre: 'nodo virtual',
  ingles: 'virtual node',
  variantes: ['nodos virtuales', 'vnode', 'vnodes', 'ficha', 'fichas', 'token'],
  necesidad: 'Con un punto por máquina, a unas les toca un trozo de círculo enorme y a otras casi nada.',
  definicion:
    'Cada uno de los puntos que una misma máquina tiene en el círculo. Sus claves son las de los tramos de todos ellos.',
  frontera:
    'Es una posición en un reparto. No es otro sistema operativo, y si se apaga la máquina se van todos sus nodos virtuales a la vez.',
  falsosAmigos: [
    {
      palabra: 'virtual machine',
      idioma: 'en',
      aclaracion:
        'Una máquina virtual es un ordenador simulado. Un nodo virtual es un número y, si acaso, el proceso que atiende sus claves.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hashing-consistente',
      vinculo: 'parte-de',
      explicacion: 'Iguala lo que le toca a cada máquina.',
    },
    {
      termino: 'lista-de-preferencia',
      vinculo: 'se-distingue-de',
      explicacion: 'Las copias se cuentan por máquinas, y los nodos virtuales repetidos se saltan.',
    },
  ],
  citas: [
    { recurso: '16_pap_2001_stoica_morris_karger_chord_sigcomm', lugar: '§6.2, pp. 8-9' },
    { recurso: '16_pap_2007_decandia_dynamo_amazon_sosp', lugar: '§4.2, p. 6' },
  ],
});
