import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `void recorrer(const Nodo *n, Punto ojo, const auto &visitar) {
    if (n == nullptr) return;
    bool de_cara = lado(n->pared, ojo) > 0;
    recorrer((de_cara ? n->delante : n->detras).get(), ojo, visitar);
    visitar(n->pared);
    recorrer((de_cara ? n->detras : n->delante).get(), ojo, visitar);
}
`;

const diseccion: Diseccion = {
  id: 'dis-recorrer-el-arbol',
  titulo: 'Seis líneas que ordenan todas las paredes',
  pregunta: '¿Cómo sale el orden sin haber comparado ninguna distancia?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Si no hay nodo, no hagas nada. Mira de qué lado de la pared está el ojo. Recorre primero esa mitad, después visita la pared, y al final recorre la otra.',
  tramos: {
    recibe: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 60 }],
    'recibe/nodo': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 28 }],
    'recibe/visitar': [{ linea: 1, columna: 41, lineaFinal: 1, columnaFinal: 60 }],
    fin: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 30 }],
    lado: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 44 }],
    cerca: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 70 }],
    'cerca/eleccion': [{ linea: 4, columna: 14, lineaFinal: 4, columnaFinal: 48 }],
    'cerca/get': [{ linea: 4, columna: 48, lineaFinal: 4, columnaFinal: 54 }],
    visita: [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 23 }],
    lejos: [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 70 }],
  },
  piezas: [
    {
      id: 'recibe',
      padre: null,
      nombre: 'Lo que recibe',
      categoria: 'ilustracion',
      queEs: 'Un nodo del árbol, dónde está el ojo y qué hacer con cada pared.',
      porQue:
        'Son las tres cosas que hacen falta. El nodo cambia en cada llamada, y las otras dos llegan hasta el fondo como están.',
    },
    {
      id: 'recibe/nodo',
      padre: 'recibe',
      nombre: '`const Nodo *n`',
      categoria: 'ilustracion',
      queEs: 'El árbol que cuelga de un nodo. La primera vez es la raíz.',
      porQue: 'Es un puntero para que pueda no haber nada, que es lo que pasa al final de cada rama.',
      sinElla: 'Con una referencia haría falta preguntar antes de cada llamada.',
    },
    {
      id: 'recibe/visitar',
      padre: 'recibe',
      nombre: '`const auto &visitar`',
      categoria: 'norma',
      queEs:
        'Cualquier cosa a la que se pueda llamar con una pared. Con `auto` en un parámetro, la función es una plantilla, y el compilador hace una versión para cada tipo que se le dé.',
      porQue:
        'El mismo recorrido sirve para escribir letras, para pintar y para comprobar el orden con cien mil rayos.',
      sinElla: 'Habría que escribir el recorrido tres veces.',
      cita: { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.4.6 \\[dcl.fct\\]' },
    },
    {
      id: 'fin',
      padre: null,
      nombre: 'El final de una rama',
      categoria: 'ilustracion',
      queEs: 'Si no hay nodo, no hace nada.',
      porQue: 'Al otro lado de la última pared no queda ninguna.',
      sinElla: 'La función leería lo que hay detrás de un puntero nulo, y el programa se caería.',
    },
    {
      id: 'lado',
      padre: null,
      nombre: 'De qué lado está el ojo',
      categoria: 'ilustracion',
      queEs:
        'Dos productos y una comparación por nodo. Dice si el ojo está delante de la recta de esta pared o detrás.',
      porQue: 'Es lo único que se decide al ejecutar. Lo demás ya estaba en el árbol.',
      detalle: [
        'Si el ojo está justo en la recta da igual por dónde se empiece. La pared se ve de canto y ninguna de las dos mitades tapa a la otra.',
      ],
      sinElla: 'El orden sería siempre el mismo, y solo valdría para un sitio.',
      cita: { recurso: '15_lib_1997_abrash_gpbb_ch59_quake_bsp_trees', lugar: '§ Visibility Ordering' },
    },
    {
      id: 'cerca',
      padre: null,
      nombre: 'Primero, la mitad del ojo',
      categoria: 'ilustracion',
      queEs: 'Se llama a sí misma con la mitad en la que está el ojo.',
      porQue:
        'Para que algo tape a una pared tiene que estar en medio. Desde el ojo hasta cualquier punto de su propia mitad no se cruza la recta, así que nada del otro lado puede estar en medio.',
      casos: [
        { cuando: 'El ojo está delante de la pared', pasa: 'Se baja por `delante`.' },
        { cuando: 'Está detrás', pasa: 'Se baja por `detras`.' },
      ],
      sinElla: 'Esa mitad entera no se pintaría.',
      cita: { recurso: '15_lib_1997_abrash_gpbb_ch59_quake_bsp_trees', lugar: '§ Visibility Determination' },
    },
    {
      id: 'cerca/eleccion',
      padre: 'cerca',
      nombre: '`de_cara ? n->delante : n->detras`',
      categoria: 'norma',
      queEs: 'Una de las dos ramas, según lo que haya salido en la línea anterior.',
      porQue:
        'Da la rama misma, y no una copia, porque las dos son variables del mismo tipo. Un `unique_ptr` no se puede copiar.',
      sinElla: 'Harían falta dos `if` con las mismas tres líneas cambiadas de orden.',
      cita: { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.16 \\[expr.cond\\]' },
    },
    {
      id: 'cerca/get',
      padre: 'cerca',
      nombre: '`.get()`',
      categoria: 'norma',
      queEs: 'Da el puntero que guarda el `unique_ptr`, sin quitárselo.',
      porQue: 'La función mira el árbol y no se queda con él.',
      sinElla: 'No compilaría, porque un `unique_ptr` no se convierte solo en un puntero.',
      cita: {
        recurso: '07-spec-2023-wg21-cpp23-n4950',
        lugar: '§20.3.1.3.5 \\[unique.ptr.single.observers\\]',
      },
    },
    {
      id: 'visita',
      padre: null,
      nombre: 'En medio, la pared del nodo',
      categoria: 'ilustracion',
      queEs: 'La pared por la que pasa el corte.',
      porQue:
        'Está en la frontera. Puede tapar a lo de la otra mitad, y a ella solo la puede tapar lo de la mitad del ojo, que ya ha salido.',
      sinElla: 'Se recorrería el árbol sin que pasara nada.',
    },
    {
      id: 'lejos',
      padre: null,
      nombre: 'Al final, la otra mitad',
      categoria: 'ilustracion',
      queEs: 'Lo que queda al otro lado de la recta.',
      porQue: 'Todo lo que ha salido hasta aquí está más cerca, o no se cruza con ello.',
      detalle: [
        'Si se cambian de sitio esta línea y la cuarta salen de lejos a cerca, que es el orden del pintor.',
        'En `R_RenderBSPNode`, DOOM pregunta antes si la caja que envuelve esta mitad se ve. Si no, se la salta entera.',
      ],
      sinElla: 'No se pintaría nada de lo que hay detrás de la primera pared.',
      cita: { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'r_bsp.c, R_RenderBSPNode' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'lado',
      hacia: 'cerca/eleccion',
      explicacion: 'Dice cuál de las dos ramas es la del ojo.',
    },
    {
      tipo: 'controla',
      desde: 'lado',
      hacia: 'lejos',
      explicacion: 'La que no se ha elegido antes va aquí.',
    },
    {
      tipo: 'precede',
      desde: 'cerca',
      hacia: 'visita',
      explicacion: 'Lo de este lado puede tapar a la pared.',
    },
    {
      tipo: 'precede',
      desde: 'visita',
      hacia: 'lejos',
      explicacion: 'La pared puede tapar a lo del otro lado.',
    },
    {
      tipo: 'controla',
      desde: 'fin',
      hacia: 'cerca',
      explicacion: 'Cada llamada baja un nivel, y aquí se para.',
    },
    { tipo: 'alimenta', desde: 'recibe/nodo', hacia: 'lado', explicacion: 'La pared del nodo da la recta.' },
    {
      tipo: 'alimenta',
      desde: 'cerca/eleccion',
      hacia: 'cerca/get',
      explicacion: 'De la rama elegida se saca el puntero.',
    },
    {
      tipo: 'controla',
      desde: 'recibe/visitar',
      hacia: 'visita',
      explicacion: 'Lo que se hace con la pared lo ha decidido quien llama.',
    },
  ],
  recorridos: [
    {
      id: 'un-nodo',
      titulo: 'Un nodo con el ojo detrás',
      pasos: [
        { pieza: 'recibe/nodo', texto: 'Llega el nodo de la pared `B`, que tiene cosas en las dos mitades.' },
        { pieza: 'lado', texto: '`lado` da un número negativo. El ojo está detrás.' },
        { pieza: 'cerca', texto: 'Se baja por `detras`, y de ahí salen todas las paredes de esa mitad.' },
        { pieza: 'visita', texto: 'Sale `B`.' },
        { pieza: 'lejos', texto: 'Se baja por `delante`, donde está lo que `B` podría tapar.' },
      ],
    },
    {
      id: 'al-final',
      titulo: 'Al final de una rama',
      pasos: [
        { pieza: 'recibe/nodo', texto: 'Llega un puntero nulo.' },
        { pieza: 'fin', texto: 'Se acaba esta llamada, y sigue la que estaba esperando.' },
      ],
    },
  ],
  fuentes: [
    { recurso: '15_pap_1980_fuchs_kedem_naylor_bsp_visible_surface', lugar: '§1' },
    { recurso: '15_lib_1997_abrash_gpbb_ch59_quake_bsp_trees', lugar: '§ Visibility Determination' },
  ],
};

export default diseccion;
