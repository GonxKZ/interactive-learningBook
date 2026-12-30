import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const sedgewick = (lugar: string) => ({ recurso: 'sedgewick-2008-llrb', lugar });
const guibas = (lugar: string) => ({ recurso: 'guibas-sedgewick-1978-rbtree', lugar });

/** Lo que imprime `arboles-equilibrados/por-dentro`. */
const visto = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'lo escribe `arboles-equilibrados/por-dentro`',
});

const lamina: Lamina = {
  id: 'lam-nodo-rojinegro',
  titulo: 'Un nodo rojinegro, suelto y en su árbol',
  pregunta: '¿Qué guarda cada nodo de un `std::map` y qué quiere decir su color?',
  omite: [
    'Es el nodo de libstdc++ 15 en x86-64, para un `std::map<long, long>`. Con otra clave u otro valor cambia la última parte.',
    'El árbol tiene nueve claves. Es el que sale al meter 1, 9, 2, 8, 3, 7, 4, 6 y 5, que no son las del programa que mide el nodo.',
    'No se dibujan los bytes que `malloc` pone delante de cada nodo.',
  ],
  fuentes: [guibas('pp. 8 y 9'), sedgewick('pp. 1 a 3')],
  piezas: [
    {
      id: 'nodo',
      padre: null,
      nombre: 'Un nodo de `std::map`',
      categoria: 'implementacion',
      queEs: '48 bytes, 32 para el árbol y 16 para la pareja.',
      porQue: 'Cada clave está en su propio trozo de memoria y no se mueve de ahí mientras exista.',
      cifras: [visto('lo que ocupa', '48 bytes')],
      termino: 'arbol-rojinegro',
    },
    {
      id: 'nodo/color',
      padre: 'nodo',
      nombre: 'El color',
      categoria: 'implementacion',
      queEs: 'Un 0 si es rojo y un 1 si es negro.',
      porQue:
        'Bastaría un bit. Se guarda en un `enum` de 4 bytes, y los 4 siguientes van vacíos para que el puntero caiga en un múltiplo de 8.',
      sinElla: 'No se sabría qué nodos van juntos, ni cuándo hay que arreglar el árbol.',
      ocupa: { regla: 'bytes del nodo', desde: 0, hasta: 3 },
    },
    {
      id: 'nodo/padre',
      padre: 'nodo',
      nombre: 'La dirección del padre',
      categoria: 'implementacion',
      queEs: 'Un puntero hacia arriba.',
      porQue:
        'Con él se puede ir de una clave a la siguiente sin haber guardado el camino, que es lo que hace `++` en un iterador.',
      sinElla: 'Un iterador tendría que llevar consigo todos los nodos por los que ha bajado.',
      ocupa: { regla: 'bytes del nodo', desde: 8, hasta: 15 },
      termino: 'puntero',
    },
    {
      id: 'nodo/izquierdo',
      padre: 'nodo',
      nombre: 'El hijo izquierdo',
      categoria: 'implementacion',
      queEs: 'La dirección de las claves menores, o un puntero nulo.',
      porQue: 'Por aquí se baja cuando la clave buscada es menor.',
      sinElla: 'El árbol sería una lista.',
      ocupa: { regla: 'bytes del nodo', desde: 16, hasta: 23 },
    },
    {
      id: 'nodo/derecho',
      padre: 'nodo',
      nombre: 'El hijo derecho',
      categoria: 'implementacion',
      queEs: 'La dirección de las claves mayores, o un puntero nulo.',
      porQue: 'Por aquí se baja cuando la clave buscada es mayor.',
      sinElla: 'El árbol sería una lista.',
      ocupa: { regla: 'bytes del nodo', desde: 24, hasta: 31 },
    },
    {
      id: 'nodo/pareja',
      padre: 'nodo',
      nombre: 'La pareja',
      categoria: 'implementacion',
      queEs: 'La clave y el valor, uno al lado del otro.',
      porQue: 'La clave se compara y el valor se devuelve. Es lo único que pidió guardar el programa.',
      detalle: [
        'De los 48 bytes, a una búsqueda le hacen falta en cada nodo la clave y uno de los dos hijos.',
      ],
      ocupa: { regla: 'bytes del nodo', desde: 32, hasta: 47 },
    },
    {
      id: 'arbol',
      padre: null,
      nombre: 'Nueve claves en un rojinegro',
      categoria: 'ilustracion',
      queEs: 'Cinco nodos negros y cuatro rojos.',
      porQue: 'De la raíz a cualquier hueco se pasa por dos negros, vayas por donde vayas.',
      cita: sedgewick('p. 3'),
    },
    {
      id: 'arbol/raiz',
      padre: 'arbol',
      nombre: 'La raíz y sus rojos',
      categoria: 'ilustracion',
      queEs: 'La 4 es negra, y la 2 y la 8, que cuelgan de ella, rojas.',
      porQue: 'Las tres forman un nodo de tres claves, que tiene cuatro hijos.',
      cita: guibas('p. 9'),
    },
    {
      id: 'arbol/suelta',
      padre: 'arbol',
      nombre: 'Una negra sin rojos',
      categoria: 'ilustracion',
      queEs: 'La 1. También la 3 y la 9.',
      porQue: 'Es un nodo de una sola clave, y tiene sitio para dos más.',
    },
    {
      id: 'arbol/llena',
      padre: 'arbol',
      nombre: 'Una negra con dos rojos',
      categoria: 'ilustracion',
      queEs: 'La 6, con la 5 a un lado y la 7 al otro.',
      porQue: 'Es un nodo de tres claves y no le cabe otra. La siguiente que llegue aquí lo partirá.',
    },
    {
      id: 'ancho',
      padre: null,
      nombre: 'Las mismas claves en un 2-3-4',
      categoria: 'ilustracion',
      queEs: 'Un árbol en el que cada nodo tiene una, dos o tres claves.',
      porQue: 'Aquí se ve por qué está equilibrado. Todas las hojas están a la misma profundidad.',
      cita: sedgewick('p. 1'),
    },
    {
      id: 'ancho/arriba',
      padre: 'ancho',
      nombre: 'El nodo de arriba',
      categoria: 'ilustracion',
      queEs: 'Las claves 2, 4 y 8, y cuatro hijos.',
      porQue: 'Tres claves dejan cuatro intervalos, y de cada uno cuelga un nodo.',
    },
    {
      id: 'ancho/hojas',
      padre: 'ancho',
      nombre: 'Las hojas',
      categoria: 'ilustracion',
      queEs: 'Cuatro, con las claves 1, 3, 5 6 7 y 9.',
      porQue: 'El árbol crece por arriba, partiendo la raíz, y ninguna se queda más abajo que las demás.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'nodo/izquierdo',
      hacia: 'arbol/suelta',
      explicacion: 'En la clave 2, el puntero izquierdo lleva a la 1.',
    },
    {
      tipo: 'apunta',
      desde: 'nodo/derecho',
      hacia: 'arbol/llena',
      explicacion: 'En la clave 4, el derecho lleva a la 8, y el izquierdo de la 8, a la 6.',
    },
    {
      tipo: 'describe',
      desde: 'nodo/color',
      hacia: 'arbol/raiz',
      explicacion: 'Un rojo va en el mismo nodo ancho que su padre. Un negro empieza uno nuevo.',
    },
    {
      tipo: 'equivale',
      desde: 'arbol/raiz',
      hacia: 'ancho/arriba',
      explicacion: 'Junta la 4 con sus dos rojos y sale este nodo.',
    },
    {
      tipo: 'equivale',
      desde: 'arbol/llena',
      hacia: 'ancho/hojas',
      explicacion: 'La 6 y sus dos rojos son la hoja con tres claves.',
    },
    {
      tipo: 'apunta',
      desde: 'nodo/padre',
      hacia: 'arbol/raiz',
      explicacion: 'En la clave 6, lleva a la 8, que es un rojo de este grupo.',
    },
    {
      tipo: 'necesita',
      desde: 'nodo/pareja',
      hacia: 'nodo/izquierdo',
      explicacion: 'Primero se compara la clave y después se elige uno de los dos hijos.',
    },
  ],
  recorridos: [
    {
      id: 'buscar',
      titulo: 'Buscar la clave 5',
      pasos: [
        {
          pieza: 'arbol/raiz',
          texto: 'La 5 es mayor que la 4. Se baja a la 8, y como es menor, a la izquierda.',
        },
        { pieza: 'arbol/llena', texto: 'La 6 es mayor que 5. A la izquierda está la 5.' },
        {
          pieza: 'nodo/pareja',
          texto: 'Se ha pasado por cuatro nodos, y de cada uno han hecho falta la clave y un puntero.',
        },
        { pieza: 'nodo/color', texto: 'Los colores no se han mirado en ningún momento.' },
      ],
    },
    {
      id: 'mismo-arbol',
      titulo: 'De rojinegro a nodos anchos',
      pasos: [
        { pieza: 'arbol/raiz', texto: 'Mete los rojos en el nodo de su padre.' },
        { pieza: 'ancho/arriba', texto: 'Quedan tres claves juntas y cuatro huecos entre ellas.' },
        { pieza: 'arbol/suelta', texto: 'Una negra sola es un nodo con una clave.' },
        { pieza: 'ancho/hojas', texto: 'Todas las hojas quedan en el segundo piso. Cada piso es un negro.' },
      ],
    },
  ],
};

export default lamina;
