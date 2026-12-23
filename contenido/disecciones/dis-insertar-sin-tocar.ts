import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const OKASAKI = '09-1996-okasaki-purely-functional-data-structures-thesis';

const texto = `def inserta(arbol, clave):
    if arbol is None:
        return Nodo(None, clave, None)
    if clave < arbol.clave:
        return Nodo(inserta(arbol.izquierda, clave), arbol.clave, arbol.derecha)
    if clave > arbol.clave:
        return Nodo(arbol.izquierda, arbol.clave, inserta(arbol.derecha, clave))
    return arbol
`;

const diseccion: Diseccion = {
  id: 'dis-insertar-sin-tocar',
  titulo: 'Insertar en un árbol sin cambiar ningún nodo',
  pregunta: '¿Qué parte del árbol viejo acaba en el nuevo?',
  gramatica: 'python',
  texto,
  seLee:
    'Se baja como en una búsqueda. Al volver, cada nodo del camino se sustituye por uno nuevo, que señala al nuevo por el lado por el que se bajó y al viejo por el otro.',
  tramos: {
    hueco: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 22 }],
    hoja: [{ linea: 3, columna: 16, lineaFinal: 3, columnaFinal: 39 }],
    baja: [{ linea: 5, columna: 21, lineaFinal: 5, columnaFinal: 52 }],
    nuevo: [{ linea: 5, columna: 16, lineaFinal: 5, columnaFinal: 81 }],
    comparte: [{ linea: 5, columna: 67, lineaFinal: 5, columnaFinal: 80 }],
    espejo: [{ linea: 7, columna: 16, lineaFinal: 7, columnaFinal: 81 }],
    estaba: [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 17 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: 'Se ha llegado a un hueco',
      categoria: 'ilustracion',
      queEs: 'El sitio en el que tendría que estar la clave, y no hay nada.',
      porQue: 'Aquí acaba la bajada.',
    },
    {
      id: 'hoja',
      padre: null,
      nombre: 'El nodo de la clave',
      categoria: 'ilustracion',
      queEs: 'Un nodo recién creado, sin hijos.',
      porQue: 'Es el único que lleva un dato que antes no estaba.',
    },
    {
      id: 'nuevo',
      padre: null,
      nombre: 'La copia de un nodo del camino',
      categoria: 'ilustracion',
      queEs: 'Un nodo con la misma clave que el viejo y un hijo distinto.',
      porQue: 'El viejo no se puede cambiar, porque lo sigue usando la versión de antes.',
      cita: { recurso: OKASAKI, lugar: 'p. 2' },
    },
    {
      id: 'baja',
      padre: 'nuevo',
      nombre: 'El lado por el que se baja',
      categoria: 'ilustracion',
      queEs: 'La versión nueva del subárbol de la izquierda.',
      porQue: 'La clave va por ahí, así que ese lado cambia.',
    },
    {
      id: 'comparte',
      padre: 'nuevo',
      nombre: 'El lado que se comparte',
      categoria: 'ilustracion',
      queEs: 'La dirección del subárbol derecho del nodo viejo. No se mira qué hay dentro.',
      porQue: 'Puede tener medio millón de nodos, y cuesta lo mismo que si tuviera uno.',
      sinElla: 'Habría que copiar el árbol entero en cada inserción.',
    },
    {
      id: 'espejo',
      padre: null,
      nombre: 'Lo mismo, por la derecha',
      categoria: 'ilustracion',
      queEs: 'Si la clave es mayor, se comparte la izquierda y se rehace la derecha.',
      porQue: 'En cada nivel se rehace un nodo y se comparte un lado.',
    },
    {
      id: 'estaba',
      padre: null,
      nombre: 'La clave ya estaba',
      categoria: 'ilustracion',
      queEs: 'Devuelve el mismo nodo.',
      porQue: 'No hay nada que añadir. Aun así, al volver se copian los nodos de encima.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'hueco', hacia: 'hoja', explicacion: 'Al llegar a él se crea la hoja.' },
    { tipo: 'alimenta', desde: 'hoja', hacia: 'baja', explicacion: 'Es lo que recibe el nodo de encima.' },
    { tipo: 'precede', desde: 'baja', hacia: 'nuevo', explicacion: 'Primero se hace el lado que cambia.' },
    {
      tipo: 'apunta',
      desde: 'nuevo',
      hacia: 'comparte',
      explicacion: 'Al mismo subárbol que el nodo viejo.',
    },
    {
      tipo: 'equivale',
      desde: 'espejo',
      hacia: 'nuevo',
      explicacion: 'El mismo trabajo, con los lados cambiados.',
    },
    {
      tipo: 'alimenta',
      desde: 'estaba',
      hacia: 'baja',
      explicacion: 'El nodo de encima recibe el de siempre.',
    },
  ],
  recorridos: [
    {
      id: 'meter-el-tres',
      titulo: 'Meter el 3 en un árbol con el 8, el 4 y el 12',
      pasos: [
        { pieza: 'baja', texto: 'En el 8, el 3 es menor. Se baja por la izquierda, y en el 4 otra vez.' },
        { pieza: 'hueco', texto: 'A la izquierda del 4 no hay nada.' },
        { pieza: 'hoja', texto: 'Se crea el nodo del 3.' },
        { pieza: 'nuevo', texto: 'Se crea otro 4 que lo señala, y después otro 8 que señala a ese 4.' },
        { pieza: 'comparte', texto: 'El 8 nuevo y el 8 viejo tienen a la derecha el mismo 12.' },
      ],
    },
  ],
  fuentes: [{ recurso: OKASAKI, lugar: '§1.1, p. 2' }],
};

export default diseccion;
