import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-rojinegro',
  nombre: 'árbol rojinegro',
  ingles: 'red-black tree',
  variantes: [
    'árboles rojinegros',
    'rojinegro',
    'rojinegros',
    'árbol rojo-negro',
    'red-black tree',
    'red-black trees',
  ],
  necesidad:
    'Un árbol en el que cada nodo puede tener dos, tres o cuatro hijos se mantiene equilibrado casi solo, y programarlo con nodos de tres clases es un engorro.',
  definicion:
    'Árbol de búsqueda con un bit de color en cada nodo. Un nodo rojo va pegado a su padre negro, como si los dos fueran uno más ancho. Nunca hay dos rojos seguidos, y de la raíz a cualquier hueco se pasa por el mismo número de negros.',
  frontera:
    'No tiene la altura mínima ni obliga a que los dos lados se parezcan. Asegura que ningún camino es más del doble de largo que otro, y con eso basta para que la altura crezca como el logaritmo.',
  falsosAmigos: [
    {
      palabra: 'rojo',
      idioma: 'es',
      aclaracion:
        'El color no dice que algo vaya mal ni que sea más importante. Podrían ser un cero y un uno.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'El núcleo de Linux trae el suyo, `rbtree`, y cada programa pone el que necesite.' },
    cpp: {
      como: 'Es lo que hay dentro de `std::map` y `std::set` en libstdc++. La norma pide que las operaciones cuesten lo que cuestan, y no dice con qué árbol.',
    },
    java: {
      como: '`TreeMap` es uno. `HashMap` convierte en rojinegras las listas que se alargan demasiado.',
    },
    python: { noExiste: 'No viene ninguno.' },
    rust: { noExiste: 'La biblioteca usa árboles B.' },
    cuda: { noExiste: 'No viene ninguno.' },
  },
  vecinos: [
    {
      termino: 'arbol-binario-de-busqueda',
      vinculo: 'es-un',
      explicacion: 'Para buscar, el color no se mira.',
    },
    {
      termino: 'rotacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Al insertar bastan dos como mucho, y lo demás es cambiar colores.',
    },
  ],
  citas: [
    { recurso: 'guibas-sedgewick-1978-rbtree', lugar: 'pp. 8 y 9' },
    { recurso: 'sedgewick-2008-llrb', lugar: 'pp. 1 a 3' },
  ],
});
