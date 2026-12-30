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
  fuentes: [
    guibas('pp. 8 y 9'),
    sedgewick('pp. 1 a 3'),
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§23.2.7.1 y §23.4.3.1' },
  ],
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
      queEs: 'Cinco claves negras y cuatro rojas.',
      porQue: 'De la raíz a cualquier hueco se pasa por dos negras, vayas por donde vayas.',
      cita: sedgewick('p. 3'),
    },
    {
      id: 'arbol/raiz',
      padre: 'arbol',
      nombre: 'La raíz y sus dos rojas',
      categoria: 'ilustracion',
      queEs: 'La 4 es negra, y la 2 y la 8, que cuelgan de ella, rojas.',
      porQue: 'Las tres forman un nodo de tres claves, que tiene cuatro hijos.',
      cita: guibas('p. 9'),
    },
    {
      id: 'arbol/suelta',
      padre: 'arbol',
      nombre: 'Una negra sin rojas',
      categoria: 'ilustracion',
      queEs: 'La 1. También la 3 y la 9.',
      porQue: 'Es un nodo de una sola clave, y tiene sitio para dos más.',
    },
    {
      id: 'arbol/llena',
      padre: 'arbol',
      nombre: 'Una negra con dos rojas',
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
      explicacion: 'Una clave roja va en el mismo nodo ancho que su padre. Una negra empieza otro.',
    },
    {
      tipo: 'equivale',
      desde: 'arbol/raiz',
      hacia: 'ancho/arriba',
      explicacion: 'Junta la 4 con sus dos rojas y sale este nodo.',
    },
    {
      tipo: 'equivale',
      desde: 'arbol/llena',
      hacia: 'ancho/hojas',
      explicacion: 'La 6 y sus dos rojas son la hoja con tres claves.',
    },
    {
      tipo: 'apunta',
      desde: 'nodo/padre',
      hacia: 'arbol/raiz',
      explicacion: 'En la clave 6, lleva a la 8, que es una roja de este grupo.',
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
      titulo: 'Buscar la 5',
      pasos: [
        {
          pieza: 'arbol/raiz',
          texto: 'Se empieza por la raíz. La 5 es mayor que la 4, así que tiene que estar a la derecha.',
        },
        { pieza: 'arbol/raiz', texto: 'Es menor que la 8. Se baja por la izquierda.' },
        { pieza: 'arbol/llena', texto: 'Y menor que la 6. Otra vez a la izquierda.' },
        {
          pieza: 'arbol/llena',
          texto: 'Aquí está. Se han mirado cuatro claves, y las otras cinco no han hecho falta.',
        },
        {
          pieza: 'nodo/izquierdo',
          texto: 'De cada nodo se han leído la clave y uno de los dos hijos. El color no lo ha mirado nadie.',
        },
      ],
    },
    {
      id: 'buscar-una-que-no-esta',
      titulo: 'Buscar la 10, que no está',
      pasos: [
        { pieza: 'arbol/raiz', texto: 'Mayor que la 4. A la derecha.' },
        { pieza: 'arbol/raiz', texto: 'Mayor que la 8. A la derecha.' },
        { pieza: 'arbol/suelta', texto: 'Mayor que la 9. A la derecha.' },
        {
          pieza: 'arbol/suelta',
          texto:
            'Y ahí no hay nada. Si la 10 estuviera en el árbol, sería en este hueco y en ningún otro, así que con tres claves basta para saber que no está.',
        },
      ],
    },
    {
      id: 'la-siguiente',
      titulo: 'Pasar de una clave a la siguiente',
      pasos: [
        {
          pieza: 'nodo/derecho',
          texto:
            'Un iterador está en la 6. Como tiene hijo derecho, la siguiente es la menor de las que cuelgan por ahí.',
        },
        {
          pieza: 'arbol/llena',
          texto: 'Se baja a la derecha y luego a la izquierda todo lo que se pueda. Es la 7.',
        },
        {
          pieza: 'nodo/padre',
          texto:
            'De la 7 no cuelga nada a la derecha, y toca subir. A la 6 se llega desde la derecha, así que ya había salido.',
        },
        {
          pieza: 'arbol/raiz',
          texto: 'Se sigue subiendo. A la 8 se llega desde la izquierda, y esa es la siguiente.',
        },
      ],
    },
    {
      id: 'contar-negras',
      titulo: 'Contar las negras de cada camino',
      pasos: [
        { pieza: 'arbol/suelta', texto: 'Hasta la 1 se pasa por tres claves. Dos son negras, la 4 y la 1.' },
        { pieza: 'arbol/llena', texto: 'Hasta la 5 se pasa por cuatro. Negras, otra vez dos, la 4 y la 6.' },
        { pieza: 'arbol/suelta', texto: 'Hasta la 9, la 4 y la 9. Se baje por donde se baje son dos.' },
      ],
    },
    {
      id: 'mismo-arbol',
      titulo: 'De rojinegro a nodos anchos',
      pasos: [
        { pieza: 'arbol/raiz', texto: 'Se pone cada roja al lado de la negra de la que cuelga.' },
        {
          pieza: 'ancho/arriba',
          texto:
            'La 2, la 4 y la 8 son un solo nodo de tres claves. Entre ellas y por los lados quedan cuatro huecos.',
        },
        {
          pieza: 'arbol/suelta',
          texto: 'La 1, la 3 y la 9 no tienen rojas. Cada una es un nodo de una clave.',
        },
        {
          pieza: 'ancho/hojas',
          texto:
            'La 6 se lleva a la 5 y a la 7. Las cuatro hojas quedan en el segundo piso, y cada piso es una negra del camino.',
        },
      ],
    },
    {
      id: 'meter-la-10',
      titulo: 'Meter la 10, que cabe',
      pasos: [
        {
          pieza: 'arbol/suelta',
          texto: 'Se baja como si se buscara, y se acaba en el hueco de la derecha de la 9.',
        },
        {
          pieza: 'arbol/suelta',
          texto:
            'Ahí se cuelga, de roja. Su padre es negro, o sea que en el nodo ancho de la 9 había sitio. No hay nada que arreglar.',
        },
      ],
    },
    {
      id: 'meter-la-5',
      titulo: 'Meter la 5, que cabe girando',
      pasos: [
        {
          pieza: 'ancho/hojas',
          texto:
            'Así estaba el árbol con ocho claves. A la 5 le toca ir con la 6 y la 7, que son dos y dejan sitio.',
        },
        {
          pieza: 'arbol/llena',
          texto:
            'Se cuelga de roja debajo de la 6, que también es roja. Y las dos rojas de un nodo tienen que colgar de la de en medio.',
        },
        {
          pieza: 'arbol/llena',
          texto:
            'Un giro lo arregla. La 6 sube, la 7 baja a su derecha, y se cambian los colores. En la memoria ningún nodo se mueve de sitio.',
        },
        {
          pieza: 'nodo',
          texto:
            'Solo se escribe en ellos. En el de la 6 cambian el color, el padre y el hijo derecho. En los nodos anchos de delante todo sigue igual.',
        },
      ],
    },
    {
      id: 'meter-la-6',
      titulo: 'Meter la 6, que no cabe',
      pasos: [
        {
          pieza: 'ancho/hojas',
          texto:
            'Un paso antes, con siete claves, la hoja de en medio está llena. A la 6 le toca ir justo ahí.',
        },
        {
          pieza: 'ancho/hojas',
          texto:
            'Son cuatro claves donde caben tres. En el otro dibujo se ven dos rojas seguidas, la 7 y la 6, y es roja también la 3, que cuelga al otro lado de la 4.',
        },
        {
          pieza: 'ancho/arriba',
          texto:
            'Se pintan de negro la 3 y la 7, y de rojo la 4. Con eso la hoja se ha partido en dos y la 4 ha subido al nodo de arriba.',
        },
        {
          pieza: 'arbol/raiz',
          texto:
            'Ahora las dos rojas seguidas son la 8 y la 4. Arriba había sitio, así que solo están mal puestas. Se gira dos veces y queda la 4 en medio.',
        },
      ],
    },
    {
      id: 'quitar-la-4',
      titulo: 'Quitar la 4, que tiene dos ramas',
      pasos: [
        {
          pieza: 'arbol/raiz',
          texto:
            'Al irse deja un hueco, y hay dos ramas que colgar. Lo ocupa la clave que va detrás. Se busca a la derecha y luego todo a la izquierda, y es la 5.',
        },
        {
          pieza: 'arbol/raiz',
          texto:
            'El nodo de la 5 sube entero y se pinta del color que tenía la 4. Como era roja, a ningún camino le falta una negra.',
        },
      ],
    },
    {
      id: 'quitar-la-1',
      titulo: 'Quitar la 1, que está sola en su nodo',
      pasos: [
        {
          pieza: 'ancho/hojas',
          texto: 'Su nodo ancho se queda sin claves. Por ese lado ya solo se pasa por una negra.',
        },
        {
          pieza: 'ancho/hojas',
          texto:
            'Al de la 3, que está al lado, no le sobra ninguna. Entonces baja la 2 y se junta con ella. En el rojinegro son dos colores, la 2 a negra y la 3 a roja.',
        },
      ],
    },
  ],
};

export default lamina;
