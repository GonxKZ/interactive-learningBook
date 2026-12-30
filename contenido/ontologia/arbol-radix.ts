import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-radix',
  nombre: 'árbol radix',
  ingles: 'radix tree',
  variantes: ['árboles radix', 'trie', 'radix tree', 'árbol de prefijos', 'árbol radix adaptativo'],
  necesidad:
    'Comparar claves enteras en cada piso repite trabajo. Si todas empiezan por las mismas letras, se vuelven a leer una y otra vez.',
  definicion:
    'Árbol en el que se baja por los trozos de la clave, un byte en cada piso por ejemplo, sin comparar claves entre sí. Lo que se ha leído hasta un nodo es el principio de todas las que cuelgan de él.',
  frontera:
    'Su altura depende de lo larga que sea la clave y no de cuántas haya. Saca las claves en orden solo si sus bytes están escritos de modo que ordenarlos sea ordenarlas, y con los enteros de un PC hay que darles la vuelta.',
  falsosAmigos: [
    {
      palabra: 'ordenación radix',
      idioma: 'es',
      aclaracion:
        'Ordena números cifra a cifra. Comparte la idea de mirar la clave por trozos, y no es un árbol.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'puntero',
      vinculo: 'se-implementa-con',
      explicacion: 'El trozo de clave dice qué hijo toca, y el hijo es una dirección.',
    },
    {
      termino: 'arbol-b',
      vinculo: 'alternativa-a',
      explicacion: 'Los dos dejan recorrer las claves en orden. Este no las compara.',
    },
  ],
  citas: [{ recurso: 'leis-2013-art', lugar: 'pp. 3 y 4' }],
});
