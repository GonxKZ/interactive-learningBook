import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'skip-list',
  nombre: 'skip list',
  ingles: 'skip list',
  variantes: ['skip lists', 'lista con atajos', 'listas con atajos'],
  necesidad:
    'En una lista ordenada hay que pasar por todos los elementos. Con atajos que se salten la mitad, la cuarta parte y así, se buscaría tan deprisa como en un árbol, y mantenerlos exactos al insertar sería carísimo.',
  definicion:
    'Lista ordenada en la que cada nodo está en el primer piso y, a suertes, en algunos de los de arriba. Cada piso enlaza menos nodos que el de abajo. Se busca desde el más alto, avanzando mientras no se pase uno y bajando cuando se pasaría.',
  frontera:
    'No garantiza nada en el peor caso. Lo que se sabe es que la mala suerte es muy poco probable, y que no depende de las claves que se metan.',
  falsosAmigos: [
    {
      palabra: 'lista por saltos',
      idioma: 'es',
      aclaracion:
        'Se llama *skip* porque los pisos de arriba se saltan nodos. La lista de abajo los tiene todos.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No viene en la biblioteca.' },
    cpp: { noExiste: 'No viene en la biblioteca.' },
    java: { como: '`ConcurrentSkipListMap`, para usarla desde varios hilos a la vez.' },
    python: { noExiste: 'No viene en la biblioteca.' },
    rust: { noExiste: 'No viene en la biblioteca.' },
    cuda: { noExiste: 'No viene en la biblioteca.' },
  },
  vecinos: [
    {
      termino: 'puntero',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada nodo tiene uno por cada piso en el que está.',
    },
    {
      termino: 'arbol-binario-de-busqueda',
      vinculo: 'alternativa-a',
      explicacion: 'Hace lo mismo sin girar nada.',
    },
  ],
  citas: [{ recurso: 'pugh-1990-skiplists', lugar: 'pp. 1 a 4' }],
});
