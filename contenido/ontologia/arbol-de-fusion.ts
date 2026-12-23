import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-de-fusion',
  nombre: 'árbol de fusión',
  ingles: 'fusion tree',
  variantes: ['árboles de fusión', 'fusion tree', 'fusion trees'],
  necesidad:
    'En cada nodo de un árbol B hay que ver entre qué claves cae la que se busca. Con muchas claves por nodo eso ya es otra búsqueda.',
  definicion:
    'Árbol B para números enteros en el que las claves de un nodo se resumen en unos pocos bits cada una, caben todas en una palabra y se comparan a la vez con una resta.',
  frontera:
    'Es un resultado sobre cuántos pasos hacen falta, y con palabras de 64 bits no compensa programarlo tal cual. La idea de comparar varias claves de una vez sí se usa, con instrucciones vectoriales.',
  falsosAmigos: [
    {
      palabra: 'fusión',
      idioma: 'es',
      aclaracion: 'No mezcla dos árboles. Lo que se junta son las claves de un nodo, en una sola palabra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-de-van-emde-boas',
      vinculo: 'alternativa-a',
      explicacion:
        'Los dos buscan entre enteros. Este va mejor cuando las palabras son largas para la cantidad de números que hay.',
    },
  ],
  citas: [{ recurso: 'mit-6851-lec12', lugar: 'p. 1' }],
});
