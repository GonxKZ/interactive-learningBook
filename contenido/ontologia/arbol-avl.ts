import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-avl',
  nombre: 'árbol AVL',
  ingles: 'AVL tree',
  variantes: ['árboles AVL', 'AVL', 'AVL tree'],
  necesidad:
    'Un árbol de búsqueda es rápido mientras sea bajo, y su altura depende del orden en que lleguen las claves. Hace falta una regla que valga para cualquier orden.',
  definicion:
    'Árbol de búsqueda en el que, en cada nodo, las alturas de los dos lados se diferencian como mucho en uno. Después de insertar o borrar se repasa el camino y se arregla con [[rotacion|rotaciones]] lo que no cumpla.',
  frontera:
    'Que se cumpla en la raíz no basta, tiene que cumplirse en todos los nodos. Y no es el árbol más bajo posible. Puede pasarse hasta un 44 % de la altura del mejor.',
  falsosAmigos: [
    {
      palabra: 'AVL',
      idioma: 'es',
      aclaracion:
        'Son las iniciales de Adelson-Velsky y Landis, que lo publicaron en 1962. No significan nada en inglés.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-binario-de-busqueda',
      vinculo: 'es-un',
      explicacion: 'Se busca igual. Cambia lo que se hace después de insertar y de borrar.',
    },
    {
      termino: 'rotacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Basta con una o con dos seguidas en cada nodo que haya que arreglar.',
    },
    {
      termino: 'arbol-rojinegro',
      vinculo: 'alternativa-a',
      explicacion: 'Guarda un color en lugar de la altura, y consiente árboles algo más altos.',
    },
  ],
  citas: [{ recurso: 'mit-6006-2020-lec07', lugar: 'pp. 1 a 5' }],
});
