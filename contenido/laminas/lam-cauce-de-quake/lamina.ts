import type { Lamina } from '#dominio/anatomia/lamina.ts';

const c64 = (lugar: string) => ({
  recurso: '15_lib_1997_abrash_gpbb_ch64_quake_visible_surface_determination',
  lugar,
});
const c66 = (lugar: string) => ({
  recurso: '15_lib_1997_abrash_gpbb_ch66_quake_hidden_surface_removal',
  lugar,
});
const c68 = (lugar: string) => ({
  recurso: '15_lib_1997_abrash_gpbb_ch68_quake_lighting_surface_caching',
  lugar,
});
const c70 = (lugar: string) => ({ recurso: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps', lugar });

const lamina: Lamina = {
  id: 'lam-cauce-de-quake',
  titulo: 'Cómo dibuja Quake una imagen',
  pregunta: '¿Qué parte del trabajo está hecha antes de encender el juego?',
  omite: [
    'El cielo, el agua y las partículas, que van por otro camino.',
    'La versión para tarjetas gráficas, que no usa ni aristas ni tramos.',
    'El sonido, la red y lo que hace cada monstruo.',
  ],
  fuentes: [
    c70('§ Preprocessing the World y § Drawing the World'),
    c66('§ Drawing Moving Objects'),
    c68('§ Surface Caching'),
  ],
  piezas: [
    {
      id: 'antes',
      padre: null,
      nombre: 'Al hacer el nivel',
      categoria: 'ilustracion',
      queEs: 'Tres programas que se ejecutan una vez, en el ordenador de quien hace el juego.',
      porQue: 'Lo que tarden no lo nota el jugador.',
      sinElla: 'Habría que hacerlo en cada imagen.',
      cita: c70('§ Preprocessing the World'),
    },
    {
      id: 'cortar',
      padre: 'antes',
      nombre: 'Construir el árbol',
      categoria: 'implementacion',
      queEs:
        'Une los bloques que ha puesto el diseñador, tira las caras que dan al exterior y corta el espacio en hojas.',
      porQue: 'Del árbol sale el orden, y de las hojas, los sitios de los que se apunta qué se ve.',
      sinElla: 'No habría orden ni hojas.',
      termino: 'arbol-bsp',
      cifras: [
        { nombre: 'Polígonos de más por los cortes', valor: 'del 10 al 15 %', categoria: 'implementacion' },
      ],
      cita: c70('§ Preprocessing the World'),
    },
    {
      id: 'ver',
      padre: 'antes',
      nombre: 'Calcular lo que se ve',
      categoria: 'implementacion',
      queEs: 'Para cada hoja, mira a qué otras se puede llegar con la vista a través de los huecos.',
      porQue: 'Es la cuenta más cara de todas.',
      sinElla: 'Habría que buscar lo visible en cada imagen, y tarda más donde más cosas hay.',
      termino: 'conjunto-potencialmente-visible',
      cifras: [
        {
          nombre: 'Por nivel',
          valor: 'de 10 a 30 minutos',
          categoria: 'implementacion',
          matiz: 'en un Alpha de cuatro procesadores',
        },
      ],
      cita: c70('§ The Potentially Visible Set (PVS)'),
    },
    {
      id: 'iluminar',
      padre: 'antes',
      nombre: 'Medir la luz',
      categoria: 'implementacion',
      queEs:
        'Lleva la luz de cada lámpara hasta las paredes que alcanza y guarda una medida cada 16 téxeles.',
      porQue: 'La luz de una lámpara quieta no cambia.',
      sinElla: 'No habría sombras en las paredes.',
      termino: 'mapa-de-luz',
      cita: c70('§ The Potentially Visible Set (PVS)'),
    },
    {
      id: 'imagen',
      padre: null,
      nombre: 'En cada imagen',
      categoria: 'ilustracion',
      queEs: 'Lo que se hace con el árbol, las listas y la luz ya calculados, en el orden en que se hace.',
      porQue: 'Aquí cuenta cada ciclo.',
      sinElla: 'No se vería nada.',
      cita: c70('§ Drawing the World'),
    },
    {
      id: 'hoja',
      padre: 'imagen',
      nombre: 'Buscar la hoja del ojo',
      categoria: 'implementacion',
      queEs: 'Baja por el árbol, una sola rama en cada nodo, hasta la hoja en la que está el ojo.',
      porQue: 'De ella sale la lista de lo que se puede ver.',
      sinElla: 'No se sabría qué lista usar.',
      cita: { recurso: 'id-software-1997-quake', lugar: 'WinQuake/model.c, Mod_PointInLeaf' },
    },
    {
      id: 'marcar',
      padre: 'imagen',
      nombre: 'Marcar las hojas',
      categoria: 'implementacion',
      queEs: 'Descomprime la lista y apunta en cada hoja visible el número de esta imagen.',
      porQue: 'Con el número no hay que borrar las marcas de la imagen anterior, porque ya no coinciden.',
      sinElla: 'Se recorrería el nivel entero.',
      cifras: [{ nombre: 'Todas las listas de un nivel', valor: 'unos 20 KB', categoria: 'implementacion' }],
      cita: c64('§ Breakthrough!'),
    },
    {
      id: 'recorrer',
      padre: 'imagen',
      nombre: 'Recorrer el árbol',
      categoria: 'implementacion',
      queEs: 'De cerca a lejos. Se salta las ramas sin marcar y las que tienen su caja fuera de la pirámide.',
      porQue: 'Una caja que se descarta se lleva por delante todo lo que tiene dentro.',
      sinElla: 'Se recortarían polígonos que no se van a ver.',
      termino: 'frustum-de-vision',
      cita: c70('§ Drawing the World'),
    },
    {
      id: 'aristas',
      padre: 'imagen',
      nombre: 'La lista de aristas',
      categoria: 'implementacion',
      queEs:
        'Recorta y proyecta cada polígono, y apunta sus bordes con el turno que le ha tocado en el recorrido.',
      porQue: 'Con todos los bordes delante se sabe qué polígono manda en cada trozo de cada línea.',
      sinElla: 'Habría que pintar los polígonos uno encima de otro.',
      cifras: [{ nombre: 'Polígonos', valor: 'unos 500 como mucho', categoria: 'implementacion' }],
      cita: c70('§ Drawing the World'),
    },
    {
      id: 'tramos',
      padre: 'imagen',
      nombre: 'Los tramos',
      categoria: 'implementacion',
      queEs: 'Trozos de línea que no se pisan. Entre todos cubren la pantalla una vez.',
      porQue: 'Cada píxel del mundo se escribe una sola vez.',
      sinElla: 'Lo tapado también se pintaría.',
      cita: c66('§ Sorted Spans'),
    },
    {
      id: 'superficies',
      padre: 'imagen',
      nombre: 'La caché de superficies',
      categoria: 'implementacion',
      queEs: 'Las paredes con la luz ya mezclada. Si falta una, se hace en ese momento.',
      porQue: 'De una imagen a otra casi todas son las mismas.',
      sinElla: 'Habría que mezclar la luz en cada píxel.',
      termino: 'cache-de-superficies',
      cifras: [
        { nombre: 'A 320 × 200', valor: '600 KB', categoria: 'implementacion' },
        { nombre: 'Hacer un téxel', valor: '2,25 ciclos', categoria: 'implementacion' },
      ],
      cita: c68('§ Surface Caching'),
    },
    {
      id: 'textura',
      padre: 'imagen',
      nombre: 'Pintar los tramos',
      categoria: 'implementacion',
      queEs: 'Copia de la superficie a la pantalla, con una división cada 16 píxeles.',
      porQue: 'La perspectiva es exacta cada 16, y en medio casi.',
      sinElla: 'Las paredes saldrían lisas.',
      termino: 'textura-con-perspectiva',
      cifras: [
        {
          nombre: 'Pintar un píxel',
          valor: '7,5 ciclos',
          categoria: 'implementacion',
          matiz: 'en un Pentium',
        },
      ],
      cita: c68('§ Size and Speed'),
    },
    {
      id: 'profundidad',
      padre: 'imagen',
      nombre: 'Rellenar la profundidad',
      categoria: 'implementacion',
      queEs: 'Escribe en otra imagen lo cerca que está cada píxel, sin leer ni comparar.',
      porQue: 'Los monstruos lo van a necesitar.',
      sinElla: 'No se sabría si un monstruo está detrás de una columna.',
      termino: 'bufer-de-profundidad',
      cifras: [
        { nombre: 'A 320 × 200', valor: '128 000 bytes', categoria: 'implementacion' },
        { nombre: 'Tiempo', valor: 'alrededor del 10 %', categoria: 'implementacion' },
      ],
      cita: c66('§ Performance Impact'),
    },
    {
      id: 'entidades',
      padre: 'imagen',
      nombre: 'Los que se mueven',
      categoria: 'implementacion',
      queEs: 'Los monstruos, las armas y las explosiones, con una comparación por píxel.',
      porQue: 'Pueden estar a medias entre varias hojas, y el orden del árbol no les sirve.',
      sinElla: 'El mundo estaría vacío.',
      cifras: [
        {
          nombre: 'Tiempo',
          valor: 'alrededor del 20 %',
          categoria: 'implementacion',
          matiz: 'cambia mucho de una escena a otra',
        },
      ],
      casos: [
        {
          cuando: 'Es una puerta',
          pasa: 'No va aquí. Se corta con el árbol y entra en la lista de aristas con el resto del mundo.',
          cita: c70('§ BSP Models'),
        },
      ],
      cita: c66('§ Drawing Moving Objects'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'cortar',
      hacia: 'ver',
      explicacion: 'Las hojas son los sitios desde los que se mira.',
    },
    {
      tipo: 'alimenta',
      desde: 'cortar',
      hacia: 'iluminar',
      explicacion: 'La luz se detiene en las paredes del árbol.',
    },
    { tipo: 'alimenta', desde: 'cortar', hacia: 'hoja', explicacion: 'Se baja por el mismo árbol.' },
    { tipo: 'alimenta', desde: 'ver', hacia: 'marcar', explicacion: 'Una lista por hoja, comprimida.' },
    { tipo: 'precede', desde: 'hoja', hacia: 'marcar', explicacion: 'Hace falta saber en qué hoja se está.' },
    {
      tipo: 'precede',
      desde: 'marcar',
      hacia: 'recorrer',
      explicacion: 'Solo se baja por las ramas marcadas.',
    },
    {
      tipo: 'alimenta',
      desde: 'recorrer',
      hacia: 'aristas',
      explicacion: 'Los polígonos llegan de cerca a lejos, cada uno con su turno.',
    },
    {
      tipo: 'transforma',
      desde: 'aristas',
      hacia: 'tramos',
      explicacion: 'Se barre cada línea de izquierda a derecha.',
    },
    {
      tipo: 'controla',
      desde: 'tramos',
      hacia: 'superficies',
      explicacion: 'Una pared sin ningún tramo no se llega a hacer.',
    },
    {
      tipo: 'alimenta',
      desde: 'iluminar',
      hacia: 'superficies',
      explicacion: 'La luz que se mezcla con la textura.',
    },
    {
      tipo: 'alimenta',
      desde: 'superficies',
      hacia: 'textura',
      explicacion: 'Los téxeles salen de aquí, ya iluminados.',
    },
    {
      tipo: 'alimenta',
      desde: 'tramos',
      hacia: 'profundidad',
      explicacion: 'Los mismos tramos, con lo cerca que está cada punto.',
    },
    {
      tipo: 'alimenta',
      desde: 'profundidad',
      hacia: 'entidades',
      explicacion: 'Cada píxel de un monstruo se compara con lo que hay apuntado.',
    },
  ],
  recorridos: [
    {
      id: 'una-pared-que-se-ve',
      titulo: 'Una pared, del plano a la pantalla',
      pasos: [
        { pieza: 'cortar', texto: 'Queda en un nodo del árbol.' },
        { pieza: 'iluminar', texto: 'Se le pegan sus medidas de luz.' },
        { pieza: 'ver', texto: 'Su hoja entra en la lista de otras.' },
        { pieza: 'marcar', texto: 'El ojo está en una de esas, y la hoja queda marcada.' },
        { pieza: 'aristas', texto: 'Se recorta, se proyecta y se apuntan sus bordes.' },
        { pieza: 'tramos', texto: 'Una columna la tapa por el medio, y le quedan tramos a los dos lados.' },
        { pieza: 'superficies', texto: 'Ya estaba hecha de la imagen anterior.' },
        { pieza: 'textura', texto: 'Se pinta de 16 en 16.' },
        { pieza: 'profundidad', texto: 'Se apunta a qué distancia está.' },
      ],
    },
    {
      id: 'una-pared-que-no',
      titulo: 'Tres maneras de no pintar una pared',
      pasos: [
        { pieza: 'marcar', texto: 'Desde esta hoja no se puede ver. No se llega a mirar.' },
        {
          pieza: 'recorrer',
          texto:
            'Se podría ver, pero está a la espalda. Se descarta con su caja y con todo lo que hay en ella.',
        },
        {
          pieza: 'tramos',
          texto:
            'Está delante y hay otra tapándola. Se ha proyectado para nada, y no se queda con ningún tramo.',
        },
      ],
    },
  ],
};

export default lamina;
