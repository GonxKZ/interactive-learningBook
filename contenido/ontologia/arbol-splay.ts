import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-splay',
  nombre: 'árbol splay',
  ingles: 'splay tree',
  variantes: ['árboles splay', 'splay', 'splay tree', 'splay trees', 'árbol biselado'],
  necesidad:
    'Los demás árboles tratan igual a todas las claves, y en un programa de verdad unas pocas se piden mucho más que las demás.',
  definicion:
    'Árbol de búsqueda que lleva a la raíz la clave que se acaba de pedir, subiéndola de dos en dos niveles con [[rotacion|rotaciones]]. No guarda alturas, colores ni nada parecido.',
  frontera:
    'Una búsqueda suelta puede recorrer todas las claves. Lo que está acotado es la suma de muchas. Y buscar escribe en el árbol, así que dos hilos no pueden leerlo a la vez sin ponerse de acuerdo.',
  falsosAmigos: [
    {
      palabra: 'splay',
      idioma: 'en',
      aclaracion:
        'Es abrir o extender, como las piernas de un compás. Aquí es el nombre de la operación que sube el nodo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-binario-de-busqueda',
      vinculo: 'es-un',
      explicacion: 'Cumple la misma regla. Cambia de forma cada vez que se usa.',
    },
    {
      termino: 'arbol-rojinegro',
      vinculo: 'alternativa-a',
      explicacion: 'Cuesta más si todas las claves se piden por igual, y menos si se repiten unas pocas.',
    },
  ],
  citas: [{ recurso: 'sleator-tarjan-1985-splay', lugar: 'pp. 652 a 658' }],
});
