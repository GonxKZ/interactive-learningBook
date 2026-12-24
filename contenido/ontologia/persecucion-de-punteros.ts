import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'persecucion-de-punteros',
  nombre: 'persecución de punteros',
  ingles: 'pointer chasing',
  variantes: ['pointer chasing', 'perseguir punteros', 'persigue punteros', 'persiguiendo punteros'],
  necesidad:
    'Para saber cuánto tarda la memoria en dar un dato hay que conseguir que el núcleo espere por cada uno, sin adelantar trabajo con el siguiente.',
  definicion:
    'Recorrido en el que la dirección de cada lectura está dentro del dato de la lectura anterior, de modo que no se puede pedir una hasta que ha llegado la otra.',
  frontera:
    'Es lo que hace cualquier programa al recorrer una lista enlazada, un árbol o un grafo. Con los nodos barajados se usa además para medir latencias. Si los nodos están en orden, la prebúsqueda adivina las direcciones y la medida ya no sirve.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paralelismo-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'Cada lectura espera a la anterior y no hay dos en camino.',
    },
    {
      termino: 'prebusqueda',
      vinculo: 'se-distingue-de',
      explicacion:
        'Las dos van de saber la dirección siguiente. Una espera a leerla y la otra intenta adivinarla.',
    },
  ],
  citas: [{ recurso: 'drepper-2007-memory', lugar: '§3.3.2, pp. 20 a 24' }],
});
