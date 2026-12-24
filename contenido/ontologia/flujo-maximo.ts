import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'flujo-maximo',
  nombre: 'flujo máximo',
  ingles: 'maximum flow',
  variantes: ['flujos máximos', 'red de flujo', 'redes de flujo', 'maximum flow', 'max flow'],
  necesidad: 'Cada tubo tiene su tope, y lo que cabe por la red entera no se ve mirándolos de uno en uno.',
  definicion:
    'Lo más que se puede mandar de un vértice a otro por un grafo en el que cada arista tiene una capacidad y en los vértices de en medio sale todo lo que entra.',
  frontera: 'Se cuenta por unidad de tiempo, y todo va a la vez. No dice cuánto tarda en llegar.',
  falsosAmigos: [
    {
      palabra: 'flujo de control',
      idioma: 'es',
      aclaracion: 'El orden en que se ejecutan las instrucciones de un programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo',
      vinculo: 'presupone',
      explicacion: 'Es uno dirigido, con una capacidad en cada arista.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6046j-2015-lec13',
      lugar: 'transparencias 2 a 4',
    },
    {
      recurso: 'dpv-2006-ch07',
      lugar: 'p. 212',
    },
  ],
});
