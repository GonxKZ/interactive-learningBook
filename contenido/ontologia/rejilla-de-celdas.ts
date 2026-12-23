import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rejilla-de-celdas',
  nombre: 'rejilla de celdas',
  ingles: 'cell list',
  variantes: ['rejilla uniforme', 'lista de celdas', 'uniform grid'],
  necesidad:
    'Cada partícula solo se empuja con las que tiene al lado, y para encontrarlas el programa las compara con todas.',
  definicion:
    'División del espacio en cuadros iguales, con las cosas de cada cuadro juntas en la memoria. Si el lado mide al menos lo que alcanza la fuerza, basta con mirar el cuadro propio y los de alrededor.',
  frontera:
    'Va bien cuando las cosas miden parecido y están repartidas por todo el espacio. Si se amontonan, unos cuadros tienen miles y otros están vacíos, y un árbol que divida más donde hay más se adapta mejor.',
  falsosAmigos: [
    {
      palabra: 'grid',
      idioma: 'en',
      aclaracion:
        'En CUDA es el conjunto de bloques de hilos que se lanzan a la vez, y no tiene que ver con el espacio.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'volcado-canonico',
      vinculo: 'se-distingue-de',
      explicacion:
        'La rejilla cambia las partículas de sitio en cada paso. El volcado las ordena por su número para poder compararlas.',
    },
  ],
  citas: [{ recurso: '17-2007-nyland-harris-prins-nbody-cuda', lugar: '§31.1, «Introduction»' }],
});
