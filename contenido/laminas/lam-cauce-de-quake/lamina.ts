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
const quake = (lugar: string) => ({ recurso: 'id-software-1997-quake', lugar: `WinQuake/${lugar}` });
const taller = (lugar: string) => ({ recurso: 'id-software-1996-quake-tools', lugar });

const lamina: Lamina = {
  id: 'lam-cauce-de-quake',
  titulo: 'Cómo dibuja Quake una imagen',
  pregunta: '¿Qué parte del trabajo está ya hecha cuando empiezas a jugar?',
  omite: [
    'El nivel está hecho para este dibujo. En el de verdad hay unos diez mil polígonos, y también escaleras, rampas y suelos a distinta altura.',
    'El constructor hace otros diez cortes que solo separan lo que queda fuera del nivel. No se dibujan.',
    'El suelo y el techo no pasan aquí por la caché. En Quake sí pasan, en trozos de 256 × 256 téxeles como mucho.',
    'Cada pared lleva un solo mapa de luz. En Quake puede llevar hasta cuatro, para las lámparas que parpadean o que se apagan.',
    'Faltan el cielo, el agua, las partículas y mirar hacia arriba y hacia abajo. La versión para tarjetas gráficas no usa ni aristas ni tramos.',
  ],
  fuentes: [
    c64('§ VSD: The Toughest 3-D Challenge of All y § The Structure of Quake Levels'),
    c70('§ Preprocessing the World y § Drawing the World'),
    c66('§ Sorted Spans y § Drawing Moving Objects'),
    c68('§ Surface Caching'),
    quake('r_main.c, r_bsp.c, r_edge.c, d_edge.c, d_surf.c y r_light.c'),
    taller('qutils/QBSP, VIS y LIGHT'),
  ],
  piezas: [
    {
      id: 'nivel',
      padre: null,
      nombre: 'El nivel',
      categoria: 'ilustracion',
      queEs: 'El plano de seis salas, visto desde arriba. Son 38 paredes, un suelo y un techo.',
      porQue: 'De él sale todo lo demás, y no cambia mientras se juega.',
      sinElla: 'No habría nada que cortar, que mirar ni que iluminar.',
      cabida: [{ cuantos: 40, de: 'polígonos' }],
      casos: [
        {
          cuando: 'Se abre un paso en una pared',
          pasa: 'El árbol, las listas y la luz ya no sirven, y hay que hacerlos otra vez.',
          recorrido: 'mover-una-pared',
        },
        {
          cuando: 'Queda una rendija al exterior',
          pasa: 'No se pueden hacer las listas, y en cada imagen se marca el nivel entero.',
          recorrido: 'una-rendija',
          cita: taller('qutils/QBSP/OUTSIDE.C, FillOutside'),
        },
      ],
    },
    {
      id: 'arbol',
      padre: null,
      nombre: 'El árbol',
      categoria: 'implementacion',
      queEs: 'El nivel partido en dos una y otra vez, hasta que dentro de cada trozo no queda ninguna pared.',
      porQue: 'Con él se sabe en qué trozo está el ojo y qué va antes que qué.',
      sinElla: 'Para saber quién tapa a quién habría que comparar cada pared con todas las demás.',
      termino: 'arbol-bsp',
      cifras: [
        {
          nombre: 'Polígonos de más por los cortes',
          valor: 'del 10 al 15 %',
          categoria: 'implementacion',
        },
      ],
      cita: c70('§ Preprocessing the World'),
    },
    {
      id: 'listas',
      padre: null,
      nombre: 'Las listas de lo que se ve',
      categoria: 'implementacion',
      queEs: 'Para cada hoja, las que se pueden llegar a ver desde algún sitio de ella.',
      porQue: 'Con mirar una lista se descarta de golpe casi todo el nivel.',
      sinElla: 'En cada imagen se bajaría también a las salas que no se ven desde ningún sitio de esta.',
      termino: 'conjunto-potencialmente-visible',
      cifras: [
        {
          nombre: 'Lo que se tarda en hacer las de un nivel',
          valor: 'de 10 a 30 minutos',
          categoria: 'implementacion',
          matiz: 'en un Alpha de cuatro procesadores',
        },
      ],
      cita: c70('§ The Potentially Visible Set (PVS)'),
    },
    {
      id: 'lamparas',
      padre: null,
      nombre: 'Las lámparas',
      categoria: 'ilustracion',
      queEs: 'Siete puntos de luz colgados cerca del techo.',
      porQue: 'De ellas se sabe todo antes de jugar, porque ni se mueven ni se mueven las paredes.',
      sinElla: 'Las paredes solo tendrían la luz de los disparos y las explosiones.',
      cita: taller('qutils/LIGHT/LTFACE.C, SingleLightFace'),
    },
    {
      id: 'luz',
      padre: null,
      nombre: 'La luz de una pared',
      categoria: 'implementacion',
      queEs: 'Cuánta luz llega a la pared del fondo, medida cada 16 téxeles. Son 11 × 7 medidas.',
      porQue: 'Trazar la luz es muy lento, y leer una medida es leer un byte.',
      sinElla: 'La pared se vería igual de clara en todas partes, sin sombras.',
      termino: 'mapa-de-luz',
      casos: [
        {
          cuando: 'Estalla algo cerca',
          pasa: 'Su luz se suma a las medidas mientras dura, y las paredes se rehacen en cada imagen.',
          recorrido: 'una-explosion',
          cita: quake('r_surf.c, R_AddDynamicLights'),
        },
      ],
      cita: c70('§ The Potentially Visible Set (PVS)'),
    },
    {
      id: 'ojo',
      padre: null,
      nombre: 'El ojo',
      categoria: 'ilustracion',
      queEs: 'Un punto del plano y hacia dónde mira. Abarca 90 grados.',
      porQue: 'La hoja en la que está decide qué lista se usa.',
      sinElla: 'No se sabría por dónde empezar a recorrer el árbol.',
      casos: [
        {
          cuando: 'Cambia de hoja',
          pasa: 'Se lee otra lista y se marca con un número nuevo.',
          recorrido: 'andar',
        },
        {
          cuando: 'Acaba dentro de algo macizo',
          pasa: 'Allí no hay hoja ni lista, y se da por visible el nivel entero.',
          recorrido: 'andar',
          cita: quake('model.c, Mod_LeafPVS'),
        },
      ],
      cita: quake('model.c, Mod_PointInLeaf'),
    },
    {
      id: 'marcas',
      padre: null,
      nombre: 'Las marcas de las hojas',
      categoria: 'implementacion',
      queEs: 'Un número en cada hoja. Las que se pueden ver llevan el de ahora, y las demás, uno viejo.',
      porQue: 'Al subir el número, las marcas de antes dejan de valer sin tener que borrarlas.',
      sinElla: 'Se bajaría por ramas en las que no hay nada que ver.',
      cita: quake('r_main.c, R_MarkLeaves'),
    },
    {
      id: 'piramide',
      padre: null,
      nombre: 'La pirámide de visión',
      categoria: 'implementacion',
      queEs: 'El trozo del nivel que cabe en la pantalla. Desde arriba se ve como una cuña.',
      porQue: 'Una rama con la caja fuera de la pirámide se deja sin mirar, con todo lo que tenga dentro.',
      sinElla: 'Se proyectaría también lo que queda a la espalda.',
      termino: 'frustum-de-vision',
      casos: [
        {
          cuando: 'El ojo gira sin moverse',
          pasa: 'Las marcas se quedan como estaban y cambian las ramas que se saltan.',
          recorrido: 'girar',
        },
      ],
      cita: quake('r_bsp.c, R_RecursiveWorldNode'),
    },
    {
      id: 'aristas',
      padre: null,
      nombre: 'La lista de aristas',
      categoria: 'implementacion',
      queEs: 'Los bordes de cada polígono, ya en la pantalla, con el turno en que ha salido del árbol.',
      porQue: 'Con todos los bordes apuntados se puede decidir quién se ve antes de pintar nada.',
      sinElla: 'Habría que pintar los polígonos unos encima de otros.',
      cifras: [
        { nombre: 'Polígonos en una imagen', valor: 'unos 500 como mucho', categoria: 'implementacion' },
      ],
      casos: [
        {
          cuando: 'Se llena',
          pasa: 'Los polígonos que faltan por llegar se quedan fuera, y en su sitio se ve el fondo.',
          recorrido: 'no-caben',
          cita: quake('r_draw.c, R_RenderFace'),
        },
      ],
      cita: c70('§ Drawing the World'),
    },
    {
      id: 'tramos',
      padre: null,
      nombre: 'Los tramos',
      categoria: 'implementacion',
      queEs: 'Los trozos en que queda repartida cada línea de la pantalla. No se pisan ni dejan huecos.',
      porQue: 'Cada píxel del mundo se pinta una sola vez.',
      sinElla: 'Se pintaría también lo que luego queda tapado.',
      casos: [
        {
          cuando: 'Un polígono queda tapado del todo',
          pasa: 'No se lleva ningún tramo, y su superficie no se llega a hacer.',
          recorrido: 'cerrar-la-puerta',
        },
      ],
      cita: c66('§ Sorted Spans'),
    },
    {
      id: 'cache',
      padre: null,
      nombre: 'La caché de superficies',
      categoria: 'implementacion',
      queEs: 'Un anillo de memoria con las paredes ya mezcladas con su luz.',
      porQue: 'De una imagen a la siguiente, casi todas son las mismas.',
      sinElla: 'La textura se mezclaría con la luz en cada píxel y en cada imagen.',
      termino: 'cache-de-superficies',
      cifras: [{ nombre: 'A 320 × 200', valor: '600 KB', categoria: 'implementacion' }],
      casos: [
        {
          cuando: 'Se llena',
          pasa: 'La aguja vuelve al principio y quita lo que haya, aunque se esté usando.',
          recorrido: 'se-llena-la-cache',
          cita: quake('d_surf.c, D_SCAlloc'),
        },
      ],
      cita: c68('§ Surface Caching'),
    },
    {
      id: 'imagen',
      padre: null,
      nombre: 'La imagen',
      categoria: 'ilustracion',
      queEs: 'Lo que se copia de la caché a la pantalla, tramo a tramo.',
      porQue:
        'La cuenta de la perspectiva solo es exacta cada 16 píxeles, y en medio se avanza a pasos iguales.',
      sinElla: 'No se vería nada.',
      termino: 'textura-con-perspectiva',
      cifras: [
        {
          nombre: 'Pintar un píxel',
          valor: '7,5 ciclos',
          categoria: 'implementacion',
          matiz: 'en un Pentium',
        },
      ],
      casos: [
        {
          cuando: 'Se divide menos veces',
          pasa: 'Con dos divisiones por tramo, la pared se tuerce. Con una cada 16 píxeles no se nota.',
          recorrido: 'de-16-en-16',
        },
      ],
      cita: c68('§ Size and Speed'),
    },
    {
      id: 'profundidad',
      padre: null,
      nombre: 'El búfer de profundidad',
      categoria: 'implementacion',
      queEs: 'Otra imagen del mismo tamaño que guarda lo cerca que está cada píxel. Lo más cercano sube más.',
      porQue: 'Los monstruos no están en el árbol, y hay que saber qué tienen delante.',
      sinElla: 'Un monstruo se vería a través de las paredes.',
      termino: 'bufer-de-profundidad',
      cifras: [
        { nombre: 'A 320 × 200', valor: '128 000 bytes', categoria: 'implementacion' },
        { nombre: 'Tiempo de la imagen', valor: 'alrededor del 10 %', categoria: 'implementacion' },
      ],
      cita: c66('§ Performance Impact'),
    },
    {
      id: 'monstruo',
      padre: null,
      nombre: 'El monstruo',
      categoria: 'ilustracion',
      queEs: 'Un modelo hecho de triángulos pequeños, que se pinta cuando el mundo ya está acabado.',
      porQue: 'Se mueve, y el orden del árbol solo vale para lo que está quieto.',
      sinElla: 'No habría a quién comparar con la profundidad.',
      cifras: [
        {
          nombre: 'Tiempo de la imagen',
          valor: 'alrededor del 20 %',
          categoria: 'implementacion',
          matiz: 'con monstruos, armas y todo lo que se mueve',
        },
      ],
      casos: [
        {
          cuando: 'Se mete detrás del pilar',
          pasa: 'Se compara píxel a píxel, y solo se escriben los que están más cerca.',
          recorrido: 'detras-del-pilar',
          cita: quake('d_polyse.c, D_PolysetDrawSpans8'),
        },
      ],
      cita: c66('§ Drawing Moving Objects'),
    },
    {
      id: 'puerta',
      padre: null,
      nombre: 'La puerta',
      categoria: 'implementacion',
      queEs: 'Una pared que se mueve. Entra en la lista de aristas con el turno de la hoja en la que está.',
      porQue: 'Es grande y plana, así que sale mejor repartirla en tramos que compararla píxel a píxel.',
      sinElla: 'Se vería siempre lo que hay al otro lado.',
      casos: [
        {
          cuando: 'Se cierra',
          pasa: 'Lo que tapa se queda sin tramos, aunque se haya recortado y proyectado igual.',
          recorrido: 'cerrar-la-puerta',
        },
      ],
      cita: c70('§ BSP Models'),
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'nivel', hacia: 'arbol', explicacion: 'Se corta por sus paredes.' },
    {
      tipo: 'alimenta',
      desde: 'arbol',
      hacia: 'listas',
      explicacion: 'Hay una lista por cada hoja, y se mira por los huecos que hay entre ellas.',
    },
    {
      tipo: 'alimenta',
      desde: 'lamparas',
      hacia: 'luz',
      explicacion: 'Cada una suma lo suyo donde no la para una pared.',
    },
    {
      tipo: 'controla',
      desde: 'ojo',
      hacia: 'marcas',
      explicacion: 'Cuando cambia de hoja, se marca otra vez.',
    },
    {
      tipo: 'alimenta',
      desde: 'listas',
      hacia: 'marcas',
      explicacion: 'De la lista salen las que se marcan.',
    },
    {
      tipo: 'controla',
      desde: 'marcas',
      hacia: 'aristas',
      explicacion: 'Por una rama sin la marca de ahora no se baja.',
    },
    {
      tipo: 'controla',
      desde: 'piramide',
      hacia: 'aristas',
      explicacion: 'Tampoco por las que caen fuera de la pirámide.',
    },
    {
      tipo: 'precede',
      desde: 'arbol',
      hacia: 'aristas',
      explicacion: 'Del recorrido sale el turno de cada polígono.',
    },
    {
      tipo: 'transforma',
      desde: 'aristas',
      hacia: 'tramos',
      explicacion: 'Se barre cada línea de izquierda a derecha, y en cada trozo manda el turno más bajo.',
    },
    {
      tipo: 'controla',
      desde: 'tramos',
      hacia: 'cache',
      explicacion: 'Solo se hacen las paredes que tienen algún tramo.',
    },
    {
      tipo: 'alimenta',
      desde: 'luz',
      hacia: 'cache',
      explicacion: 'La luz se mezcla con la textura al hacer la superficie.',
    },
    { tipo: 'alimenta', desde: 'cache', hacia: 'imagen', explicacion: 'De aquí se copian los téxeles.' },
    {
      tipo: 'alimenta',
      desde: 'tramos',
      hacia: 'profundidad',
      explicacion: 'Se recorren otra vez los mismos tramos y se apunta lo cerca que están.',
    },
    {
      tipo: 'alimenta',
      desde: 'profundidad',
      hacia: 'monstruo',
      explicacion: 'Cada píxel suyo se compara con lo que hay apuntado.',
    },
    {
      tipo: 'alimenta',
      desde: 'puerta',
      hacia: 'aristas',
      explicacion: 'Sus bordes van con los de las paredes.',
    },
  ],
  recorridos: [
    {
      id: 'una-imagen',
      titulo: 'Una imagen, de principio a fin',
      pasos: [
        {
          pieza: 'arbol',
          texto: 'Se baja por el árbol con el punto del ojo. A los seis cortes se llega a la hoja 6.',
        },
        {
          pieza: 'marcas',
          texto: 'En su lista hay seis hojas, y en las seis se escribe un 46. De 40 polígonos quedan 28.',
        },
        {
          pieza: 'piramide',
          texto:
            'Se recorre lo marcado, de cerca a lejos. Sin lo que cae fuera y sin lo que da la espalda, quedan 15.',
        },
        {
          pieza: 'aristas',
          texto: 'Se proyectan, y 13 caen en la pantalla. Cada uno apunta sus bordes con su turno.',
        },
        {
          pieza: 'tramos',
          texto: 'Se reparte cada línea. A dos polígonos los tapan otros en todas, y quedan 11.',
        },
        {
          pieza: 'cache',
          texto: 'La caché estaba vacía y hay que hacer nueve paredes. Ocupan 57 984 bytes de los 81 920.',
        },
        { pieza: 'imagen', texto: 'Los tramos se copian a la pantalla. Cada píxel se escribe una vez.' },
        {
          pieza: 'profundidad',
          texto: 'Con los mismos tramos se apunta lo cerca que está cada píxel. Lo cercano queda más alto.',
        },
        {
          pieza: 'profundidad',
          texto: 'Por último va el monstruo, que se compara píxel a píxel con lo apuntado.',
        },
      ],
    },
    {
      id: 'cortar-el-nivel',
      titulo: 'Nueve cortes hasta que no quede nada en medio',
      pasos: [
        { pieza: 'nivel', texto: 'Hay seis salas y un pilar. Todavía es todo un solo trozo.' },
        {
          pieza: 'nivel',
          texto:
            'El primer corte va por y = 8. A un lado quedan la entrada y el almacén, y al otro, el resto.',
        },
        { pieza: 'nivel', texto: 'Con cuatro cortes más, cada sala se queda en su trozo.' },
        {
          pieza: 'arbol',
          texto:
            'Al salón le hacen falta otros cuatro, por el pilar. En el árbol quedan nueve hojas y un macizo.',
        },
      ],
    },
    {
      id: 'quien-ve-a-quien',
      titulo: 'Qué se llega a ver desde la hoja 6',
      pasos: [
        { pieza: 'nivel', texto: 'La 4 y la 7 tocan con ella. Se ven seguro, y se apuntan.' },
        {
          pieza: 'nivel',
          texto: 'Por la 4 y por el hueco del fondo cabe una recta que llega a la 3.',
        },
        {
          pieza: 'nivel',
          texto: 'Otra cruza además el hueco de la capilla. Con que quepa una sola, la 1 va a la lista.',
        },
        {
          pieza: 'nivel',
          texto: 'Hacia el sur se llega a la 9. A la 2, a la 5 y a la 8 no llega ninguna recta.',
        },
        {
          pieza: 'listas',
          texto: 'Se hace lo mismo con las otras ocho. De los 81 sitios de la tabla se llenan 57.',
        },
      ],
    },
    {
      id: 'medir-la-luz',
      titulo: 'La pared del fondo, lámpara a lámpara',
      pasos: [
        {
          pieza: 'lamparas',
          texto:
            'La del oeste ilumina la parte izquierda de la pared. A la derecha no llega, porque la para el pilar.',
        },
        { pieza: 'lamparas', texto: 'La del este hace lo contrario, y deja en sombra la izquierda.' },
        {
          pieza: 'luz',
          texto: 'Donde llegan las dos se suman. Con las siete, las medidas van de 56 a 128.',
        },
      ],
    },
    {
      id: 'mover-una-pared',
      titulo: 'Se abre un paso con el nivel ya hecho',
      pasos: [
        {
          pieza: 'nivel',
          texto:
            'Hay un hueco nuevo hacia el pasillo. Se ha cortado otra vez, y todavía no hay ni listas ni luz.',
        },
        {
          pieza: 'luz',
          texto:
            'Se mide la luz. Por el hueco entra la del pasillo, y la punta de la pared pasa de 72 a 119.',
        },
        {
          pieza: 'listas',
          texto: 'Y se hacen las listas. En la de la hoja 6 ahora está también la 2.',
        },
      ],
    },
    {
      id: 'una-rendija',
      titulo: 'Una rendija en el muro',
      pasos: [
        {
          pieza: 'nivel',
          texto: 'Lo de fuera llega hasta dentro. El constructor lo ve, avisa y no deja hacer las listas.',
        },
        {
          pieza: 'marcas',
          texto: 'Se puede jugar igual. Pero sin listas se marcan las nueve hojas en cada imagen.',
        },
      ],
    },
    {
      id: 'andar',
      titulo: 'Tres pasos por el salón',
      pasos: [
        {
          pieza: 'ojo',
          texto:
            'Se pega al pilar. Sigue en la hoja 6, así que las marcas no se tocan. Se ve una sola pared.',
        },
        {
          pieza: 'ojo',
          texto: 'Se mueve a la derecha y entra en la 4. En su lista hay siete hojas, y se escribe un 47.',
        },
        {
          pieza: 'ojo',
          texto:
            'Se mete en el pilar, donde no hay hoja. Sin lista se da todo por visible, y se escribe un 48.',
        },
      ],
    },
    {
      id: 'girar',
      titulo: 'Media vuelta sin moverse del sitio',
      pasos: [
        {
          pieza: 'piramide',
          texto: 'Mira al este. La hoja es la misma, y las marcas también. Se saltan la 3 y la 9.',
        },
        {
          pieza: 'nivel',
          texto: 'Mira al sur. Ahora entra la 9 y se saltan la 3 y la 1.',
        },
      ],
    },
    {
      id: 'una-linea',
      titulo: 'La línea de los ojos, de borde en borde',
      pasos: [
        {
          pieza: 'tramos',
          texto: 'Hasta la columna 77 no hay más que la pared del oeste, y el tramo es suyo.',
        },
        {
          pieza: 'tramos',
          texto: 'Ahora hay dos a la vez, una con el turno 8 y otra con el 11. Manda la del 8.',
        },
        {
          pieza: 'tramos',
          texto: 'En la 131 empieza el pilar, que lleva el turno 2. Se cierra un tramo y se abre el suyo.',
        },
        {
          pieza: 'tramos',
          texto: 'En la 189 se acaba el pilar. La del turno 8 seguía detrás, y vuelve a mandar.',
        },
        {
          pieza: 'tramos',
          texto: 'La línea entera son diez tramos. Suman 320 píxeles, que es lo que mide.',
        },
      ],
    },
    {
      id: 'no-caben',
      titulo: 'Llegan trece polígonos y solo caben once',
      pasos: [
        {
          pieza: 'aristas',
          texto:
            'Supón que la lista solo tiene sitio para once. Los dos últimos en llegar se tiran, y son el techo y el suelo.',
        },
        {
          pieza: 'imagen',
          texto: 'Donde tendrían que verse queda el color de fondo. El juego sigue como si no pasara nada.',
        },
      ],
    },
    {
      id: 'cerrar-la-puerta',
      titulo: 'Se cierra la puerta del fondo',
      pasos: [
        {
          pieza: 'puerta',
          texto: 'La puerta no está en el árbol. Coge el turno de su hoja y apunta sus bordes con los demás.',
        },
        {
          pieza: 'tramos',
          texto: 'Lo que hay detrás se había proyectado igual, y no se lleva nada. De 11 se pasa a 8.',
        },
      ],
    },
    {
      id: 'se-llena-la-cache',
      titulo: 'Cuatro imágenes y 80 KB',
      pasos: [
        {
          pieza: 'cache',
          texto: 'Gira diez grados. Se ven las mismas nueve paredes, y no hay que hacer ninguna.',
        },
        {
          pieza: 'cache',
          texto: 'Se acerca. Tres pasan a su tamaño entero, y para la caché son otras tres.',
        },
        {
          pieza: 'cache',
          texto:
            'Mira al este y falta una. Al final no cabe, así que la aguja vuelve al principio y quita dos.',
        },
        {
          pieza: 'cache',
          texto: 'Mira otra vez al norte y hay que rehacer seis. Por el camino quita una que hacía falta.',
        },
      ],
    },
    {
      id: 'una-explosion',
      titulo: 'Estalla algo en el salón',
      pasos: [
        {
          pieza: 'luz',
          texto:
            'La luz de la explosión se suma a las medidas. Las nueve paredes que se ven hay que rehacerlas.',
        },
        {
          pieza: 'luz',
          texto: 'Un cuarto de segundo después llega menos lejos. Se rehacen las nueve otra vez.',
        },
        {
          pieza: 'cache',
          texto: 'Se ha apagado. Las que hay en la caché llevan todavía esa luz, y se hacen una vez más.',
        },
        {
          pieza: 'luz',
          texto:
            'Esta estalla al otro lado del muro y se suma igual, porque nadie mira si hay algo en medio.',
        },
      ],
    },
    {
      id: 'de-16-en-16',
      titulo: 'La misma pared con 210 divisiones, con dos y con quince',
      pasos: [
        {
          pieza: 'imagen',
          texto: 'Con una división en cada píxel, las tablas de la izquierda se estrechan como deben.',
        },
        {
          pieza: 'imagen',
          texto:
            'Solo con las de los dos extremos, salen todas igual de anchas. Una junta se ha ido 55 píxeles.',
        },
        {
          pieza: 'imagen',
          texto: 'Con una cada 16 píxeles, ninguna junta se aparta de su sitio ni medio píxel.',
        },
      ],
    },
    {
      id: 'detras-del-pilar',
      titulo: 'El monstruo se esconde',
      pasos: [
        {
          pieza: 'profundidad',
          texto: 'De sus 1139 píxeles se escriben 864. En los demás está más cerca el pilar.',
        },
        {
          pieza: 'profundidad',
          texto: 'Detrás del todo se comparan los 762 que tiene ahora, y no se escribe ninguno.',
        },
        {
          pieza: 'marcas',
          texto: 'En la hoja 5 no llega ni a compararse, porque esa hoja no lleva la marca de ahora.',
        },
      ],
    },
  ],
};

export default lamina;
