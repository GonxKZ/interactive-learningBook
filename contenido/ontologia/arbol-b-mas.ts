import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-b-mas',
  nombre: 'árbol B+',
  ingles: 'B+ tree',
  variantes: ['árboles B+', 'B+-tree', 'B+ tree', 'B+-Tree', 'B+-Trees'],
  necesidad:
    'En un [[arbol-b|árbol B]] las claves están repartidas por todos los pisos, y para leer mil seguidas hay que andar subiendo y bajando.',
  definicion:
    '[[arbol-b|Árbol B]] con todas las claves en las hojas, que además están enlazadas una con la siguiente. En los nodos de arriba solo hay copias de algunas, que sirven para saber por dónde bajar.',
  frontera:
    'Una clave de un nodo de arriba no quiere decir que esté en el árbol. Puede haberse borrado de su hoja y seguir haciendo de letrero, porque sirve igual para separar.',
  falsosAmigos: [
    {
      palabra: 'árbol B',
      idioma: 'es',
      aclaracion: 'El de Bayer y McCreight guarda claves en todos los nodos, cada una en un solo sitio.',
    },
    {
      palabra: 'árbol B*',
      idioma: 'es',
      aclaracion:
        'Un nombre que se ha usado para esta y para otra variante, que llena los nodos hasta dos tercios antes de partirlos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-b',
      vinculo: 'es-un',
      explicacion: 'Se parte y se busca igual. Cambia dónde están las claves.',
    },
  ],
  citas: [{ recurso: '16_pap_1979_comer_the_ubiquitous_b_tree', lugar: 'p. 129' }],
});
