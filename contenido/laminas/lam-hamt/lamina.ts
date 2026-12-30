import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPYTHON = { recurso: '09-2026-cpython-objects-object', lugar: 'líneas 2652 a 2658' };
const HASH = { recurso: '06-2021-nystrom-crafting-interpreters-20-hash-tables', lugar: '§20.3' };
const CONTAR = { recurso: 'mula-lemire-2018-avx2-popcnt', lugar: 'p. 1' };
const DATOS = { recurso: '08-guide-2026-python-datamodel', lugar: '`object.__hash__`' };

const lamina: Lamina = {
  id: 'lam-hamt',
  titulo: 'Buscar una palabra en un árbol de treinta y dos ramas',
  pregunta: '¿Cómo se sabe por qué rama hay que bajar sin comparar claves?',
  omite: [
    'En CPython cada hueco guarda dos direcciones, la de la clave y la de su valor. Aquí sale un solo hilo, que va a la pareja.',
    'De los cinco últimos grupos del hash no se escriben las cifras. Un bit levantado es un 1, y uno bajo, un 0.',
    'El nodo con todos los huecos lleva las cuatro ramas de la raíz de antes, para poder compararlos. CPython no lo usaría con tan pocas.',
    'En la memoria, los nodos y las parejas están repartidos sin ningún orden.',
    'En los dos recorridos de las diecisiete ramas las claves son números. De cada pareja se dibuja solo la clave, porque su valor es el mismo número, y solo se escribe la última.',
  ],
  fuentes: [CPYTHON, HASH, CONTAR, DATOS],
  piezas: [
    {
      id: 'hash',
      padre: null,
      nombre: 'El hash de la palabra',
      ingles: 'hash',
      categoria: 'ilustracion',
      queEs: 'Un número de 32 bits que se calcula a partir del texto. Aquí lo hace `crc32`.',
      porQue: 'Reparte las palabras por las ramas aunque se parezcan mucho entre ellas.',
      sinElla: 'Habría que comparar la palabra con otras para saber por dónde seguir bajando.',
      cita: HASH,
    },
    {
      id: 'primeros',
      padre: 'hash',
      nombre: 'Los cinco bits de la derecha',
      categoria: 'ilustracion',
      queEs: 'Un número del 0 al 31, que es la rama por la que se empieza. El de «silla» es el 10.',
      porQue: 'Con cinco bits se elige una entre treinta y dos.',
    },
    {
      id: 'segundos',
      padre: 'hash',
      nombre: 'Los cinco siguientes',
      categoria: 'ilustracion',
      queEs: 'La rama del segundo nivel. Para «silla» sería la 21.',
      porQue: 'Separan a las palabras que coinciden en los cinco primeros.',
    },
    {
      id: 'raiz',
      padre: null,
      nombre: 'La raíz',
      categoria: 'ilustracion',
      queEs: 'El primer nodo del árbol. Lleva un mapa de 32 bits y un hueco por cada rama que existe.',
      porQue: 'Todas las búsquedas empiezan en ella, y quien la tiene, tiene el árbol entero.',
    },
    {
      id: 'mapa',
      padre: 'raiz',
      nombre: 'El mapa de bits',
      ingles: 'bitmap',
      categoria: 'ilustracion',
      queEs: 'Un bit por cada rama posible. Vale 1 si esa rama existe.',
      porQue: 'Contando los unos que hay a la derecha de un bit se sabe en qué hueco está su rama.',
      sinElla: 'Habría que recorrer los huecos preguntando de qué rama es cada uno.',
      cita: CONTAR,
    },
    {
      id: 'pareja',
      padre: 'raiz',
      nombre: 'Una pareja',
      categoria: 'ilustracion',
      queEs: 'Una clave y su valor.',
      porQue: 'Es lo que hay al final del camino, y la única clave con la que se compara la que se busca.',
    },
    {
      id: 'hijo',
      padre: 'raiz',
      nombre: 'Un nodo más abajo',
      categoria: 'ilustracion',
      queEs: 'Otro mapa y otros huecos, para las palabras que van por la misma rama.',
      porQue: 'En un hueco cabe una sola dirección, y por la rama 18 van «mesa» y «taza».',
    },
    {
      id: 'iguales',
      padre: null,
      nombre: 'Una fila de parejas',
      ingles: 'collision node',
      categoria: 'implementacion',
      queEs: 'Un nodo sin mapa, con las parejas una detrás de otra.',
      porQue: 'Dos palabras con el mismo hash no se separan por muchos niveles que bajen.',
      cita: CPYTHON,
    },
    {
      id: 'completo',
      padre: null,
      nombre: 'Un nodo con todos los huecos',
      ingles: 'array node',
      categoria: 'implementacion',
      queEs: 'La otra clase de nodo de CPython. Ocupa lo mismo tenga las ramas que tenga.',
      porQue: 'Con muchas ramas ocupadas, el mapa ahorra poco sitio.',
      cita: CPYTHON,
    },
    {
      id: 'antes',
      padre: null,
      nombre: 'La raíz de antes',
      categoria: 'ilustracion',
      queEs: 'La raíz del árbol que había antes de poner «taza».',
      porQue: 'Quien se la guardó sigue teniendo su árbol, con cuatro palabras.',
      sinElla: 'Para volver a la versión de ayer habría que haberla copiado entera.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'primeros', hacia: 'mapa', explicacion: 'Eligen qué bit se mira.' },
    { tipo: 'controla', desde: 'segundos', hacia: 'hijo', explicacion: 'Eligen el bit en el nodo de abajo.' },
    {
      tipo: 'describe',
      desde: 'mapa',
      hacia: 'raiz',
      explicacion: 'Dice qué ramas tiene y en qué hueco están.',
    },
    { tipo: 'apunta', desde: 'raiz', hacia: 'pareja', explicacion: 'Si por esa rama va una sola palabra.' },
    { tipo: 'apunta', desde: 'raiz', hacia: 'hijo', explicacion: 'Si van dos o más.' },
    { tipo: 'apunta', desde: 'antes', hacia: 'pareja', explicacion: 'A las mismas que la raíz de ahora.' },
    { tipo: 'equivale', desde: 'completo', hacia: 'raiz', explicacion: 'Hace el mismo papel, sin mapa.' },
    { tipo: 'necesita', desde: 'iguales', hacia: 'hash', explicacion: 'Junta las que lo tienen igual.' },
  ],
  recorridos: [
    {
      id: 'buscar-silla',
      titulo: 'Buscar «silla»',
      pasos: [
        { pieza: 'hash', texto: '`crc32` lee la palabra y saca un número de 32 bits.' },
        { pieza: 'primeros', texto: 'Los cinco de la derecha son 01010, que es un 10. Esa es la rama.' },
        { pieza: 'mapa', texto: 'El bit 10 del mapa está a 1, así que la rama existe.' },
        {
          pieza: 'raiz',
          texto: 'A la derecha de ese bit solo hay otro 1, el del 2. Por eso su hueco es el 1.',
        },
        {
          pieza: 'pareja',
          texto: 'El hueco lleva a una pareja. La clave es la que se buscaba, y vale 5.',
        },
      ],
    },
    {
      id: 'buscar-taza',
      titulo: 'Buscar «taza»',
      pasos: [
        { pieza: 'hash', texto: '«taza» acaba en 10010, que es un 18.' },
        { pieza: 'mapa', texto: 'El bit 18 tiene tres unos a la derecha, así que su hueco es el 3.' },
        {
          pieza: 'hijo',
          texto: 'Ese hueco lleva a otro nodo. Se miran los cinco bits siguientes, y dan 11.',
        },
        { pieza: 'hijo', texto: 'En este mapa el 11 no tiene ningún 1 a la derecha. Le toca el hueco 0.' },
        { pieza: 'pareja', texto: 'Al final del camino está «taza», la única clave que se compara.' },
      ],
    },
    {
      id: 'buscar-alfombra',
      titulo: 'Buscar «alfombra»',
      pasos: [
        { pieza: 'hash', texto: '«alfombra» acaba en 01100, que es un 12.' },
        {
          pieza: 'mapa',
          texto: 'El bit 12 está a 0. La palabra no está, y se sabe sin haber comparado ninguna.',
        },
      ],
    },
    {
      id: 'buscar-pantalla',
      titulo: 'Buscar «pantalla»',
      pasos: [
        { pieza: 'hash', texto: '«pantalla» acaba en 01010, lo mismo que «silla».' },
        { pieza: 'mapa', texto: 'La rama 10 existe, y su hueco es el 1.' },
        { pieza: 'pareja', texto: 'La clave que hay allí es «silla». «pantalla» no está en el árbol.' },
      ],
    },
    {
      id: 'buscar-mancha',
      titulo: 'Una palabra que está en el tercer nodo',
      pasos: [
        {
          pieza: 'raiz',
          texto: '«mesa», «taza» y «mancha» van por la rama 18, y a la raíz le basta un hueco.',
        },
        { pieza: 'hijo', texto: 'Los cinco bits siguientes separan a «taza». «mesa» y «mancha» dan 23.' },
        {
          pieza: 'hijo',
          texto: 'Los otros cinco dan 9 en «mancha» y 0 en «mesa», y ya no coincide ninguna.',
        },
        {
          pieza: 'pareja',
          texto: 'Para encontrar «mancha» se han mirado tres nodos y se compara una clave.',
        },
      ],
    },
    {
      id: 'meter-taza',
      titulo: 'Poner «taza»',
      pasos: [
        { pieza: 'antes', texto: 'En la raíz de antes, el hueco de la rama 18 es el de «mesa».' },
        {
          pieza: 'hijo',
          texto: 'Se hace un nodo para las dos, que se separan con los cinco bits siguientes.',
        },
        {
          pieza: 'raiz',
          texto:
            'Y otra raíz, que en ese hueco lleva el nodo nuevo. Los otros tres llevan a las mismas parejas de siempre.',
        },
      ],
    },
    {
      id: 'no-guardar-la-nueva',
      titulo: 'Poner «taza» y no guardar la raíz',
      pasos: [
        {
          pieza: 'raiz',
          texto: 'Se hacen la pareja, el nodo y la raíz, y lo que se devuelve es la dirección de la raíz.',
        },
        {
          pieza: 'antes',
          texto:
            'Si nadie se la guarda, las tres cosas se liberan. El árbol que queda es el de antes, sin «taza».',
        },
      ],
    },
    {
      id: 'meter-plato',
      titulo: 'Poner «plato»',
      pasos: [
        { pieza: 'antes', texto: '«plato» va por la rama 5, y en la raíz de antes ese bit está a 0.' },
        {
          pieza: 'raiz',
          texto:
            'En la nueva está a 1, con otro 1 a su derecha. «plato» va en el hueco 1, y los que había a partir de ahí se corren uno.',
        },
      ],
    },
    {
      id: 'cambiar-silla',
      titulo: 'Que «silla» valga 6',
      pasos: [
        { pieza: 'pareja', texto: 'La pareja que hay no se toca. Se hace otra con el 6.' },
        { pieza: 'raiz', texto: 'Y otra raíz, que es igual menos en el hueco 1.' },
        { pieza: 'antes', texto: 'Quien busque «silla» desde la raíz de antes sigue llegando al 5.' },
      ],
    },
    {
      id: 'poner-lo-mismo',
      titulo: 'Poner «taza» con el valor que ya tenía',
      pasos: [
        { pieza: 'pareja', texto: 'Se baja hasta su pareja, y el 4 que se quiere poner es el que hay.' },
        {
          pieza: 'raiz',
          texto:
            'No hay que cambiar nada, y CPython devuelve el mismo árbol. `antes` y `ahora` son la misma raíz.',
        },
      ],
    },
    {
      id: 'quitar-taza',
      titulo: 'Quitar «taza»',
      pasos: [
        { pieza: 'hijo', texto: 'Sin «taza», en este nodo solo quedaría «mesa».' },
        {
          pieza: 'raiz',
          texto:
            'La raíz nueva lleva «mesa» en su hueco, sin otro nodo en medio, como antes de poner «taza».',
        },
        {
          pieza: 'raiz',
          texto: 'Al soltar la de antes, el nodo y «taza» se quedan sin nadie que los señale y se liberan.',
        },
      ],
    },
    {
      id: 'arbol-vacio',
      titulo: 'Poner la primera palabra',
      pasos: [
        {
          pieza: 'antes',
          texto: 'En un árbol vacío todos los bits están a 0. Se busque lo que se busque, no está.',
        },
        { pieza: 'raiz', texto: 'Con «cama», la raíz nueva tiene un 1, el del bit 2, y un hueco.' },
      ],
    },
    {
      id: 'mismo-hash',
      titulo: 'Dos palabras con el mismo hash',
      pasos: [
        { pieza: 'hash', texto: 'Estos son los siete grupos de «descosido».' },
        { pieza: 'hash', texto: '«limosnador» da los mismos. No queda ningún bit con el que separarlas.' },
        {
          pieza: 'iguales',
          texto: 'Las dos están en una fila. Se busca «limosnador», y la primera que se compara no es.',
        },
        { pieza: 'iguales', texto: 'La segunda sí. Han hecho falta dos comparaciones.' },
      ],
    },
    {
      id: 'el-mismo-para-todas',
      titulo: 'Un hash que da siempre 7',
      pasos: [
        { pieza: 'hash', texto: 'Si con cualquier palabra saliera un 7, todas irían por la misma rama.' },
        { pieza: 'iguales', texto: 'Acaban en una sola fila. Para buscar «taza» se empieza por la primera.' },
        {
          pieza: 'iguales',
          texto: '«taza» es la última, y antes de llegar a ella se han comparado las demás.',
        },
      ],
    },
    {
      id: 'diecisiete-ramas',
      titulo: 'La rama número diecisiete',
      pasos: [
        {
          pieza: 'antes',
          texto: 'Con dieciséis ramas, la raíz todavía lleva mapa. El 16 iría por una que está libre.',
        },
        {
          pieza: 'completo',
          texto:
            'La raíz nueva tiene los treinta y dos huecos, y cada rama va en el de su número. Las parejas pasan cada una a un nodo propio.',
        },
      ],
    },
    {
      id: 'volver-a-quince',
      titulo: 'Quitar ramas hasta que vuelve el mapa',
      pasos: [
        { pieza: 'completo', texto: 'Con diecisiete ramas, la raíz es de las de treinta y dos huecos.' },
        {
          pieza: 'completo',
          texto: 'Se quita el 16. Con dieciséis ramas, la nueva es todavía de la misma clase.',
        },
        {
          pieza: 'raiz',
          texto:
            'Se quita también el 15. Con quince ramas vuelve a llevar mapa, y las parejas suben a la raíz.',
        },
      ],
    },
  ],
};

export default lamina;
