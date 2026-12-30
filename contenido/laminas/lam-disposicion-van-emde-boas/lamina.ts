import type { Lamina } from '#dominio/anatomia/lamina.ts';

const COBTREE = (lugar: string) => ({ recurso: 'bender-demaine-2005-cobtree', lugar });
const DEMAINE = (lugar: string) => ({ recurso: 'demaine-2002-cache-oblivious', lugar });

const lamina: Lamina = {
  id: 'lam-disposicion-van-emde-boas',
  titulo: 'Quince nodos en tres órdenes',
  pregunta: '¿Cuántos bloques toca una búsqueda según cómo se guarde el árbol?',
  omite: [
    'El árbol tiene cuatro pisos y en cada bloque caben cuatro nodos, para que se puedan contar. Con árboles de verdad la diferencia es mucho mayor.',
    'No se dibuja lo que hay dentro de un nodo, una clave y dónde están sus dos hijos.',
    'Los bloques empiezan justo donde empieza el array. Si empezaran en otro sitio, la cuenta cambiaría algo.',
  ],
  fuentes: [COBTREE('pp. 4 y 5'), DEMAINE('pp. 16 y 17')],
  piezas: [
    {
      id: 'arbol',
      padre: null,
      nombre: 'El árbol',
      categoria: 'ilustracion',
      queEs: 'Quince nodos en cuatro pisos, numerados de arriba abajo y de izquierda a derecha.',
      porQue: 'Las tres maneras de guardarlo son del mismo árbol. Los nodos y las flechas no cambian.',
      sinElla: 'Los números de los arrays no querrían decir nada.',
    },
    {
      id: 'arbol/arriba',
      padre: 'arbol',
      nombre: 'La mitad de arriba',
      categoria: 'implementacion',
      queEs: 'Los dos primeros pisos: la raíz y sus dos hijos.',
      porQue: 'Se corta por la mitad de la altura, y este trozo se guarda primero y seguido.',
      sinElla: 'No se sabría por dónde se corta.',
      detalle: ['Si el trozo tuviera más pisos se volvería a cortar por la mitad, y así hasta un solo nodo.'],
      cita: COBTREE('p. 4'),
    },
    {
      id: 'arbol/abajo',
      padre: 'arbol',
      nombre: 'Un trozo de abajo',
      categoria: 'implementacion',
      queEs: 'El 6 con sus hijos, el 12 y el 13. Hay cuatro trozos así.',
      porQue: 'Quien llega al 6 va a pasar después por uno de los otros dos, y los encuentra al lado.',
      sinElla: 'El último paso caería casi siempre en otro bloque.',
      cita: COBTREE('p. 4'),
    },
    {
      id: 'arbol/camino',
      padre: 'arbol',
      nombre: 'El camino hasta el 13',
      categoria: 'ilustracion',
      queEs: 'Una búsqueda pasa por el 1, el 3, el 6 y el 13. Son siempre cuatro nodos.',
      porQue: 'Lo que cambia de un orden a otro es en cuántos bloques están esos cuatro.',
      sinElla: 'No habría nada que contar en los arrays.',
    },
    {
      id: 'pisos',
      padre: null,
      nombre: 'Por pisos',
      categoria: 'implementacion',
      queEs: 'Un piso entero detrás de otro, del 1 al 15.',
      porQue: 'Es como se guarda un montículo. Con una cuenta se sabe dónde están los hijos.',
      sinElla: 'Faltaría el orden más corriente, que es con el que se comparan los demás.',
      detalle: [
        'Los de arriba comparten bloque. A partir de ahí, cada piso está en otro.',
        'Las ocho búsquedas que llegan a una hoja tocan entre todas 22 bloques.',
      ],
    },
    {
      id: 'emde',
      padre: null,
      nombre: 'Disposición de van Emde Boas',
      ingles: 'van Emde Boas layout',
      categoria: 'implementacion',
      queEs: 'Primero el trozo de arriba y detrás, uno a uno, los cuatro de abajo.',
      porQue: 'Cada trozo es un árbol pequeño y está seguido, así que en un bloque caben varios pasos.',
      sinElla: 'No habría un orden bueno para todos los tamaños de bloque a la vez.',
      detalle: ['Las ocho búsquedas tocan 17 bloques.'],
      termino: 'disposicion-de-van-emde-boas',
      cita: COBTREE('p. 4'),
    },
    {
      id: 'claves',
      padre: null,
      nombre: 'Por claves',
      categoria: 'implementacion',
      queEs: 'De izquierda a derecha, que es el orden de un array ordenado. La raíz queda en medio.',
      porQue: 'Buscar así es la búsqueda dicotómica de siempre.',
      sinElla: 'No se vería que los primeros pasos, que son los que más se repiten, están muy separados.',
      detalle: ['Las ocho búsquedas tocan 18 bloques. Con quince nodos casi alcanza al anterior.'],
    },
    {
      id: 'bloque',
      padre: null,
      nombre: 'Un bloque',
      categoria: 'implementacion',
      queEs: 'Cuatro casillas seguidas, que se traen juntas.',
      porQue: 'Puede ser una línea de caché, una página o un trozo de disco. El dibujo vale igual.',
      sinElla: 'Daría lo mismo guardar el árbol de una manera que de otra.',
      cita: DEMAINE('p. 1'),
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'arbol',
      hacia: 'pisos',
      explicacion: 'Se recorre fila a fila.',
    },
    {
      tipo: 'precede',
      desde: 'arbol/arriba',
      hacia: 'arbol/abajo',
      explicacion: 'El trozo de arriba se guarda entero antes que cualquiera de los de abajo.',
    },
    {
      tipo: 'transforma',
      desde: 'arbol/abajo',
      hacia: 'emde',
      explicacion: 'Sus tres nodos quedan seguidos en el array.',
    },
    {
      tipo: 'transforma',
      desde: 'arbol',
      hacia: 'claves',
      explicacion: 'Se recorre de izquierda a derecha, con cada nodo entre sus dos hijos.',
    },
    {
      tipo: 'necesita',
      desde: 'arbol/camino',
      hacia: 'bloque',
      explicacion: 'Por cada bloque distinto que toca hay un viaje.',
    },
  ],
  recorridos: [
    {
      id: 'cortar-y-guardar',
      titulo: 'Cortar por la mitad',
      pasos: [
        {
          pieza: 'arbol/arriba',
          texto: 'Se corta el árbol por la mitad de la altura. Arriba quedan tres nodos.',
        },
        { pieza: 'arbol/abajo', texto: 'Y abajo, cuatro árboles de otros tres.' },
        { pieza: 'emde', texto: 'Se guarda el de arriba y después los de abajo, uno detrás de otro.' },
        { pieza: 'bloque', texto: 'En ningún momento se ha dicho cuánto mide el bloque.' },
      ],
    },
    {
      id: 'buscar-el-trece',
      titulo: 'Buscar el 13',
      pasos: [
        { pieza: 'arbol/camino', texto: 'El camino es 1, 3, 6 y 13.' },
        {
          pieza: 'pisos',
          texto: 'Por pisos son tres bloques. El 1 y el 3 van juntos, y el 6 y el 13, cada uno en el suyo.',
        },
        {
          pieza: 'emde',
          texto: 'Aquí son dos. El 1 y el 3 están en el primero, y el 6 y el 13, en el tercero.',
        },
        {
          pieza: 'claves',
          texto: 'Por claves también son dos. El 1 está en el segundo y los demás, en el siguiente.',
        },
      ],
    },
  ],
};

export default lamina;
