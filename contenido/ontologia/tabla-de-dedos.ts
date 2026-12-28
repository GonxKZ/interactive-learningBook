import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-dedos',
  nombre: 'tabla de dedos',
  ingles: 'finger table',
  variantes: ['tablas de dedos', 'dedo', 'dedos', 'finger table'],
  necesidad:
    'Pasar por todos los nodos del anillo para encontrar uno tarda demasiado, y que cada nodo los conozca a todos es mucho que mantener.',
  definicion:
    'Lista que guarda cada nodo de Chord con los que hay a distancias 1, 2, 4, 8 y así hasta medio círculo.',
  frontera:
    'Solo sirve para llegar antes. Con los dedos anticuados y el sucesor bien, las búsquedas acaban en el mismo nodo y tardan más.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hashing-consistente',
      vinculo: 'presupone',
      explicacion: 'Los nodos tienen que estar en un círculo con distancias.',
    },
  ],
  citas: [{ recurso: '16_pap_2001_stoica_morris_karger_chord_sigcomm', lugar: '§4.3, p. 4' }],
});
