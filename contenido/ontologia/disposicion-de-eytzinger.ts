import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'disposicion-de-eytzinger',
  nombre: 'disposición de Eytzinger',
  ingles: 'Eytzinger layout',
  variantes: ['disposición Eytzinger', 'orden de Eytzinger', 'Eytzinger', 'Eytzinger layout'],
  necesidad:
    'Una búsqueda binaria empieza por la clave del centro del array, sigue por la de un cuarto y va dando saltos. Las que más se miran están repartidas por toda la memoria.',
  definicion:
    'Manera de guardar en un array un árbol binario sin huecos, piso a piso. La raíz va en la casilla 1, y los hijos de la casilla k, en la 2k y en la 2k + 1.',
  frontera:
    'No está ordenado, y para leer las claves de menor a mayor hay que recorrer el árbol. Y cambiar de sitio las claves no acelera nada por sí solo. Lo que acelera es que con ella se sabe qué línea hay que pedir.',
  falsosAmigos: [
    {
      palabra: 'montículo',
      idioma: 'es',
      aclaracion:
        'Guarda el árbol en el array de la misma manera, y lo ordena de otra. En un montículo cada clave es menor que sus hijos, o mayor que los dos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion:
        'Los dieciséis descendientes que hay cuatro pisos más abajo caben en una, si las claves son de 4 bytes.',
    },
  ],
  citas: [{ recurso: 'slotin-2022-alg-10_binary_search_eytzinger', lugar: '«Eytzinger Layout»' }],
});
