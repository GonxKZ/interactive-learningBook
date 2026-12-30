import type { Lamina } from '#dominio/anatomia/lamina.ts';

const bsp = (lugar: string) => ({ recurso: '15_lib_1997_abrash_gpbb_ch59_quake_bsp_trees', lugar });
const niveles = (lugar: string) => ({ recurso: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps', lugar });
const fuchs = (lugar: string) => ({
  recurso: '15_pap_1980_fuchs_kedem_naylor_bsp_visible_surface',
  lugar,
});
const doom = (lugar: string) => ({ recurso: 'id-software-1997-linuxdoom-1-10', lugar });

const lamina: Lamina = {
  id: 'lam-arbol-bsp-de-un-mapa',
  titulo: 'Dos pilares, ocho paredes y diez nodos',
  pregunta: '¿Dónde está guardado el orden, si el árbol no sabe dónde está el ojo?',
  omite: [
    'Los dos pilares están hechos para este dibujo. No son de ningún nivel.',
    'Se corta por las paredes en el orden en que están escritas. Un constructor de niveles prueba muchas antes de cada corte.',
    'DOOM no guarda las paredes en los nodos. Las deja en las hojas, que son trozos de suelo sin esquinas hacia dentro.',
    'En la imagen, cada pared es de un color liso. Las texturas y el suelo no cambian quién tapa a quién.',
  ],
  fuentes: [
    fuchs('pp. 125 y 126'),
    bsp('§ Building a BSP Tree'),
    niveles('§ Preprocessing the World'),
    doom('r_main.c, R_PointOnSide'),
  ],
  piezas: [
    {
      id: 'mapa',
      padre: null,
      nombre: 'El mapa',
      categoria: 'ilustracion',
      queEs: 'El plano de dos pilares, visto desde arriba. De cada pared solo se guardan sus dos puntas.',
      porQue: 'Las paredes van del suelo al techo, y para saber cuál tapa a cuál basta con la planta.',
      sinElla: 'No habría nada que cortar ni que pintar.',
      cabida: [{ cuantos: 8, de: 'paredes' }],
      casos: [
        {
          cuando: 'Se pintan en el orden en que están escritas',
          pasa: 'Una pared de detrás acaba encima de otra que está más cerca.',
          recorrido: 'en-el-orden-de-la-lista',
        },
      ],
    },
    {
      id: 'ojo',
      padre: null,
      nombre: 'El ojo',
      categoria: 'ilustracion',
      queEs: 'Un punto del mapa y una dirección. Abarca 60 grados.',
      porQue: 'El orden de las paredes depende de dónde esté, y el árbol no.',
      sinElla: 'No habría un lado por el que empezar.',
      casos: [
        {
          cuando: 'Cruza la recta de una pared',
          pasa: 'Lo que hay a un lado y a otro de ella cambia de turno.',
          recorrido: 'cruzar-una-recta',
        },
        {
          cuando: 'Gira sin moverse',
          pasa: 'Se ven otras paredes, y el orden es el mismo.',
          recorrido: 'girar-la-cabeza',
        },
        {
          cuando: 'Se mete dentro de un pilar',
          pasa: 'Sus cuatro paredes desaparecen.',
          recorrido: 'dentro-del-pilar',
        },
      ],
    },
    {
      id: 'pantalla',
      padre: null,
      nombre: 'La imagen',
      categoria: 'ilustracion',
      queEs: 'Lo que se ve desde el ojo, en 320 columnas. Cada pared pinta las que ocupa.',
      porQue: 'En cada columna solo puede quedar una pared, la que está más cerca.',
      sinElla: 'Habría un orden y nada que hacer con él.',
      cabida: [{ cuantos: 320, de: 'columnas' }],
      casos: [
        {
          cuando: 'Se pinta del fondo hacia delante',
          pasa: 'Se pintan 380 columnas en una imagen de 320.',
          recorrido: 'del-pintor',
        },
        {
          cuando: 'Se pinta de cerca a lejos',
          pasa: 'Cada columna se pinta una vez, y hay que apuntar cuáles están llenas.',
          recorrido: 'de-cerca-a-lejos',
        },
      ],
    },
    {
      id: 'cuadrado',
      padre: 'mapa',
      nombre: 'El pilar cuadrado',
      categoria: 'ilustracion',
      queEs: 'Las paredes A, B, C y D, un cuadrado de 4 por 4.',
      porQue: 'Desde la esquina es la que está delante, y la que tapa.',
      sinElla: 'No habría nada delante del rombo, y daría igual en qué orden se pintara.',
      casos: [
        {
          cuando: 'Una de sus paredes se corre',
          pasa: 'El árbol sigue creyendo que está donde estaba, y la saca cuando no es.',
          recorrido: 'una-pared-que-se-mueve',
        },
      ],
    },
    {
      id: 'rombo',
      padre: 'mapa',
      nombre: 'El pilar en rombo',
      categoria: 'ilustracion',
      queEs: 'Las paredes E, F, G y H, otro cuadrado, girado 45 grados.',
      porQue: 'La recta de B le pasa por en medio, y por eso el árbol tiene más trozos que paredes.',
      sinElla: 'No habría que partir ninguna pared.',
    },
    {
      id: 'cara',
      padre: 'mapa',
      nombre: 'Hacia dónde mira',
      categoria: 'ilustracion',
      queEs: 'El palito que sale de cada pared. Señala el lado desde el que se ve.',
      porQue: 'Un pilar es macizo, y sus paredes solo se ven por fuera.',
      sinElla: 'Se pintarían también las de la parte de atrás, que no se ven nunca.',
      cita: bsp('§ Building a BSP Tree'),
      casos: [
        {
          cuando: 'El ojo está al otro lado',
          pasa: 'La pared da la espalda y no se pinta.',
          recorrido: 'dan-la-espalda',
        },
      ],
    },
    {
      id: 'corte',
      padre: null,
      nombre: 'La recta de corte',
      categoria: 'ilustracion',
      queEs: 'La línea por la que pasa una pared, alargada por los dos extremos.',
      porQue: 'Quien mira en línea recta la cruza una vez como mucho, y lo de su lado lo encuentra antes.',
      sinElla: 'No habría dos mitades que ordenar.',
      termino: 'arbol-bsp',
      cita: fuchs('p. 125'),
      casos: [
        {
          cuando: 'Sale un rayo del ojo',
          pasa: 'Encuentra primero lo que está en su lado, y al cruzarla ya no vuelve.',
          recorrido: 'un-rayo',
        },
      ],
    },
    {
      id: 'delante',
      padre: 'corte',
      nombre: 'Delante',
      categoria: 'ilustracion',
      queEs: 'El lado de la recta hacia el que mira la pared, y la rama en la que cuelga lo que hay en él.',
      porQue: 'Si el ojo está de este lado, lo de aquí va antes.',
      sinElla: 'Se perdería todo lo que queda a ese lado.',
    },
    {
      id: 'detras',
      padre: 'corte',
      nombre: 'Detrás',
      categoria: 'ilustracion',
      queEs: 'El otro lado de la recta, y la rama en la que cuelga lo que hay en él.',
      porQue: 'Si el ojo está de este lado, es esta la que va antes.',
      sinElla: 'Se perdería la otra parte del mapa.',
    },
    {
      id: 'cuenta',
      padre: null,
      nombre: 'La cuenta del lado',
      categoria: 'ilustracion',
      queEs:
        'Dos multiplicaciones y una resta, con las dos puntas de una pared y un punto. El signo dice de qué lado está el punto.',
      porQue: 'Es lo único que se pregunta en cada nodo, al hacer el árbol y al recorrerlo.',
      sinElla: 'No se sabría por qué rama bajar.',
      cita: doom('r_main.c, R_PointOnSide'),
      casos: [
        {
          cuando: 'Da 0',
          pasa: 'El punto está en la recta, y la pared se ve de canto.',
          recorrido: 'justo-en-la-recta',
        },
      ],
    },
    {
      id: 'pared-e',
      padre: 'rombo',
      nombre: 'La pared E',
      categoria: 'ilustracion',
      queEs: 'Va de (9, 4) a (12, 7), y la recta de B la cruza en (11, 6).',
      porQue: 'Tiene un trozo a cada lado, y no puede ir entera a ninguno de los dos montones.',
      sinElla: 'El árbol tendría dos nodos menos.',
      cita: niveles('§ Preprocessing the World'),
      casos: [
        {
          cuando: 'La cruza la recta de otra',
          pasa: 'Se parte por ahí, y cada montón se lleva su trozo.',
          recorrido: 'partir-la-e',
        },
        {
          cuando: 'Se queda entera',
          pasa: 'Desde algunos sitios sale en un turno que no es el suyo.',
          recorrido: 'sin-partirla',
        },
      ],
    },
    {
      id: 'arbol',
      padre: null,
      nombre: 'El árbol',
      categoria: 'ilustracion',
      queEs: 'Diez nodos. Cada uno guarda una pared, o un trozo, y lo que queda a cada lado de ella.',
      porQue: 'Se hace una vez y vale para cualquier sitio del ojo.',
      sinElla: 'Habría que comparar cada pared con las demás cada vez que el ojo se mueve.',
      cabida: [{ cuantos: 10, de: 'nodos' }],
      cita: bsp('§ Visibility Determination'),
      casos: [
        {
          cuando: 'Se construye',
          pasa: 'Cada pared corta lo que queda en dos montones, hasta que no queda ninguna.',
          recorrido: 'construir',
        },
        {
          cuando: 'El ojo está en (0, 0)',
          pasa: 'Salen A, D, C, E, H, G, F, B, E y F.',
          recorrido: 'desde-la-esquina',
        },
        {
          cuando: 'El ojo está en (16, 5)',
          pasa: 'Salen F, H, G, E, C, D, B, F, E y A.',
          recorrido: 'desde-el-otro-lado',
        },
      ],
    },
    {
      id: 'raiz',
      padre: 'arbol',
      nombre: 'La raíz, A',
      categoria: 'ilustracion',
      queEs: 'La primera pared de la lista, y el primer corte.',
      porQue: 'Alguna tiene que ser la primera, y de cuál sea depende la forma del árbol.',
      sinElla: 'No habría por dónde empezar a bajar.',
      casos: [
        {
          cuando: 'Se empieza por E',
          pasa: 'Salen ocho nodos en vez de diez, y cinco niveles en vez de siete.',
          recorrido: 'empezar-por-e',
        },
      ],
    },
    {
      id: 'nodo-b',
      padre: 'arbol',
      nombre: 'El nodo de B',
      categoria: 'ilustracion',
      queEs: 'El segundo corte. Tiene paredes a los dos lados.',
      porQue: 'B solo puede salir cuando ha salido todo lo que está en el lado del ojo.',
      sinElla: 'Se perderían B y lo que cuelga de ella, que son nueve de los diez nodos.',
    },
    {
      id: 'vacio',
      padre: 'arbol',
      nombre: 'Un hueco',
      categoria: 'ilustracion',
      queEs: 'Una rama de la que no cuelga nada. Es un trozo de suelo que ya no corta ninguna pared.',
      porQue: 'Quien baja por el árbol llega siempre a uno, y así se sabe en qué parte del mapa está.',
      sinElla: 'Al bajar no se sabría dónde parar.',
      cabida: [{ cuantos: 11, de: 'huecos' }],
      cita: doom('r_main.c, R_PointInSubsector'),
      casos: [
        {
          cuando: 'Se busca el trozo en el que está el ojo',
          pasa: 'Con cuatro cuentas se llega a él.',
          recorrido: 'buscar-el-sitio',
        },
      ],
    },
    {
      id: 'salida',
      padre: null,
      nombre: 'El orden en que salen',
      categoria: 'ilustracion',
      queEs: 'Las diez en fila. A ninguna la tapa otra que salga después.',
      porQue: 'Es lo que se le pide al árbol cada vez que el ojo se mueve.',
      sinElla: 'Se pintarían en cualquier orden, y las de lejos taparían a las de cerca.',
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'mapa',
      hacia: 'arbol',
      explicacion: 'Con las ocho paredes se hace el árbol, una sola vez.',
    },
    {
      tipo: 'describe',
      desde: 'arbol',
      hacia: 'corte',
      explicacion: 'Cada nodo guarda una pared, y con sus dos puntas ya se sabe la recta.',
    },
    {
      tipo: 'necesita',
      desde: 'cuenta',
      hacia: 'ojo',
      explicacion: 'Se hace con el sitio del ojo y con las dos puntas de la pared del nodo.',
    },
    {
      tipo: 'controla',
      desde: 'cuenta',
      hacia: 'arbol',
      explicacion: 'El signo dice por qué rama se baja primero.',
    },
    {
      tipo: 'transforma',
      desde: 'corte',
      hacia: 'pared-e',
      explicacion: 'La de B la parte en dos por el punto (11, 6).',
    },
    {
      tipo: 'alimenta',
      desde: 'arbol',
      hacia: 'salida',
      explicacion: 'Al recorrerlo van saliendo las paredes.',
    },
    {
      tipo: 'alimenta',
      desde: 'salida',
      hacia: 'pantalla',
      explicacion: 'Las paredes se pintan en ese orden, o en el contrario.',
    },
    {
      tipo: 'controla',
      desde: 'ojo',
      hacia: 'pantalla',
      explicacion: 'De hacia dónde mira depende qué paredes caben en la imagen.',
    },
    {
      tipo: 'precede',
      desde: 'cuadrado',
      hacia: 'rombo',
      explicacion: 'Desde la esquina, el pilar cuadrado tapa parte del rombo.',
    },
    {
      tipo: 'describe',
      desde: 'cara',
      hacia: 'delante',
      explicacion: 'El lado al que señala el palito es el que se llama delante.',
    },
    {
      tipo: 'controla',
      desde: 'cuenta',
      hacia: 'detras',
      explicacion: 'Si da menos de cero, el ojo está en este lado, y es la rama por la que se baja primero.',
    },
    {
      tipo: 'precede',
      desde: 'raiz',
      hacia: 'nodo-b',
      explicacion: 'A corta el mapa entero, y B, lo que ha quedado detrás de A.',
    },
    {
      tipo: 'posee',
      desde: 'raiz',
      hacia: 'vacio',
      explicacion: 'Delante de A no hay ninguna pared, así que esa rama acaba en un hueco.',
    },
  ],
  recorridos: [
    {
      id: 'en-el-orden-de-la-lista',
      titulo: 'Pintarlas en el orden en que están escritas',
      pasos: [
        { pieza: 'pantalla', texto: 'A va la primera. Está a la izquierda y ocupa 126 columnas.' },
        {
          pieza: 'pantalla',
          texto: 'B y C dan la espalda al ojo y no se pintan. D llega hasta la columna 258.',
        },
        {
          pieza: 'pantalla',
          texto: 'E está detrás de D, pero se pinta encima, porque le toca después.',
        },
        {
          pieza: 'pantalla',
          texto: 'Con H pasa lo mismo. Se han pintado 380 columnas en una imagen de 320, y ha salido mal.',
        },
        {
          pieza: 'pantalla',
          texto: 'Así es como tenía que quedar. D tapa a E, y H solo asoma por donde D se acaba.',
        },
      ],
    },
    {
      id: 'un-rayo',
      titulo: 'Un rayo solo cruza la recta una vez',
      pasos: [
        { pieza: 'mapa', texto: 'Del ojo sale un rayo hacia el rombo.' },
        {
          pieza: 'mapa',
          texto: 'A 4,1 da con D y a 6,9, con C. Las dos están en el lado del ojo.',
        },
        {
          pieza: 'mapa',
          texto: 'A 12,2 cruza la recta de B, y ya no puede volver a este lado.',
        },
        {
          pieza: 'mapa',
          texto: 'Por eso lo que encuentra después está más lejos. Son E, a 13,2, y F, a 13,9.',
        },
        {
          pieza: 'mapa',
          texto: 'Este otro rayo no llega a cruzarla, y las cuatro que corta están en el lado del ojo.',
        },
      ],
    },
    {
      id: 'construir',
      titulo: 'Se hace el árbol, pared a pared',
      pasos: [
        { pieza: 'mapa', texto: 'Son ocho paredes en una lista. Se coge la primera, que es A.' },
        {
          pieza: 'arbol',
          texto: 'Su recta deja a las otras siete detrás. Delante no hay nada, y queda un hueco.',
        },
        {
          pieza: 'arbol',
          texto:
            'Con la segunda, B, salen dos montones. Su recta parte E y F, y cada montón se lleva un trozo.',
        },
        {
          pieza: 'arbol',
          texto:
            'En el de delante están los dos trozos pequeños. Se coge el de E, y el de F le queda detrás.',
        },
        {
          pieza: 'arbol',
          texto: 'En el de detrás va primero C, que deja el rombo delante y a D detrás.',
        },
        {
          pieza: 'arbol',
          texto: 'Las cuatro del rombo quedan una debajo de otra. Son diez nodos en siete niveles.',
        },
      ],
    },
    {
      id: 'partir-la-e',
      titulo: 'La recta de B parte la pared E',
      pasos: [
        { pieza: 'mapa', texto: 'Detrás de A han quedado siete paredes, y la que corta ahora es B.' },
        {
          pieza: 'pared-e',
          texto:
            'Se hace la cuenta con las dos puntas de E. Una da −8 y la otra, 4, así que hay una a cada lado.',
        },
        {
          pieza: 'pared-e',
          texto: 'Para ir de −8 a 4 se pasa por 0 a los dos tercios, y ahí está la recta de B, en (11, 6).',
        },
        {
          pieza: 'arbol',
          texto:
            'Se parte por ese punto. El trozo de arriba va al montón de delante y el de abajo, al de detrás.',
        },
        { pieza: 'rombo', texto: 'F se parte en (13, 6). De seis paredes han salido ocho.' },
      ],
    },
    {
      id: 'sin-partirla',
      titulo: 'Dejar enteras E y F',
      pasos: [
        {
          pieza: 'arbol',
          texto: 'Nadie las parte. Van enteras al montón de detrás de B, que es donde tienen más.',
        },
        {
          pieza: 'mapa',
          texto: 'El ojo está en (16, 7), delante de B. Un rayo suyo da con F a 3,7 y con B a 12.',
        },
        {
          pieza: 'pantalla',
          texto:
            'Como el ojo está delante de B, el árbol la saca antes que a F, y quedan siete columnas de B donde se tendría que ver F.',
        },
      ],
    },
    {
      id: 'desde-la-esquina',
      titulo: 'Quién va antes desde la esquina',
      pasos: [
        { pieza: 'mapa', texto: 'El ojo está en (0, 0) y mira hacia el pilar cuadrado.' },
        {
          pieza: 'arbol',
          texto: 'La cuenta de A da 8, así que el ojo está delante. Ahí no hay nada, y sale A.',
        },
        {
          pieza: 'arbol',
          texto: 'En B da −24. El ojo está detrás y se baja por ahí, y B tiene que esperar.',
        },
        { pieza: 'arbol', texto: 'En C pasa lo mismo. Detrás está D, que sale, y luego sale C.' },
        {
          pieza: 'arbol',
          texto: 'Delante de C está el rombo. Su primera es E, que da 10 y no tiene nada delante, y sale.',
        },
        {
          pieza: 'arbol',
          texto: 'F y G esperan. La última es H, que sale, y al volver hacia arriba salen G y F.',
        },
        { pieza: 'arbol', texto: 'Se ha acabado todo lo de detrás de B, y por fin le toca a ella.' },
        { pieza: 'salida', texto: 'Al final va lo que está delante de B, los dos trozos pequeños.' },
      ],
    },
    {
      id: 'desde-el-otro-lado',
      titulo: 'El mismo árbol desde la otra punta',
      pasos: [
        { pieza: 'mapa', texto: 'El ojo se pasa a (16, 5). El árbol es el mismo de antes.' },
        {
          pieza: 'arbol',
          texto: 'En A da −56. Ahora el ojo está detrás, y A va a ser la última.',
        },
        {
          pieza: 'arbol',
          texto: 'B da −4 y C, 40, así que se baja por detrás de B y por delante de C, hasta F, que sale.',
        },
        {
          pieza: 'arbol',
          texto: 'Luego H, G y E. Desde la esquina era al revés, E la primera del rombo y F la última.',
        },
        { pieza: 'arbol', texto: 'Salen C y D, y después B, que tenía todo eso detrás.' },
        {
          pieza: 'salida',
          texto: 'Los dos trozos de arriba y A, que desde aquí es la que está más lejos.',
        },
      ],
    },
    {
      id: 'justo-en-la-recta',
      titulo: 'Cuando la cuenta da 0',
      pasos: [
        {
          pieza: 'mapa',
          texto: 'El ojo anda por debajo del rombo. En (10, 0), la cuenta de G da −3, y G da la espalda.',
        },
        {
          pieza: 'mapa',
          texto: 'En (11, 0) da 0. El ojo está en la recta de G y la ve de canto, sin ancho ninguno.',
        },
        { pieza: 'pantalla', texto: 'En (12, 0) da 3. Ha pasado delante, y G ocupa 187 columnas.' },
      ],
    },
    {
      id: 'cruzar-una-recta',
      titulo: 'Un paso que cambia el orden',
      pasos: [
        { pieza: 'mapa', texto: 'En (0, 5) el ojo está detrás de B, y la cuenta da −4.' },
        { pieza: 'mapa', texto: 'En (0, 7) ha cruzado su recta, y la misma cuenta da 4.' },
        {
          pieza: 'salida',
          texto: 'Lo que está delante de B sale ahora antes que todo lo de detrás.',
        },
      ],
    },
    {
      id: 'girar-la-cabeza',
      titulo: 'Girar la cabeza sin moverse',
      pasos: [
        {
          pieza: 'pantalla',
          texto: 'El ojo no se mueve. Mira más hacia arriba, y en la imagen solo quedan A y D.',
        },
        { pieza: 'pantalla', texto: 'Se da la vuelta, y en la imagen no cae ninguna.' },
        {
          pieza: 'salida',
          texto:
            'El orden ha sido el mismo las tres veces, porque la cuenta no pregunta hacia dónde se mira.',
        },
      ],
    },
    {
      id: 'dentro-del-pilar',
      titulo: 'Con el ojo metido en un pilar',
      pasos: [
        {
          pieza: 'mapa',
          texto: 'El ojo se ha metido en el pilar cuadrado, y las cuatro cuentas dan −8.',
        },
        {
          pieza: 'pantalla',
          texto: 'Como está detrás de las cuatro, no se pinta ninguna, y se ve el rombo a través de C.',
        },
      ],
    },
    {
      id: 'dan-la-espalda',
      titulo: 'Las que no hace falta pintar',
      pasos: [
        {
          pieza: 'pantalla',
          texto: 'Del fondo hacia delante y sin saltarse ninguna, se pintan 760 columnas.',
        },
        {
          pieza: 'cara',
          texto:
            'La cuenta de C da −24, así que el ojo está detrás de ella, y siempre la tapa otra de su pilar.',
        },
        {
          pieza: 'pantalla',
          texto: 'Sin las cinco que están así quedan 380, y la imagen es la misma.',
        },
        {
          pieza: 'mapa',
          texto: 'Desde (16, 5) son otras. Solo miran hacia el ojo C y los dos trozos de F.',
        },
      ],
    },
    {
      id: 'del-pintor',
      titulo: 'Del fondo hacia delante',
      pasos: [
        {
          pieza: 'pantalla',
          texto:
            'Primero va lo más lejano, los trozos de arriba. El de F da la espalda, y el de E ocupa 8 columnas.',
        },
        { pieza: 'pantalla', texto: 'B, F y G dan la espalda. H se pinta, y son 91 columnas.' },
        { pieza: 'pantalla', texto: 'Después va el trozo grande de E, que ocupa 23.' },
        {
          pieza: 'pantalla',
          texto: 'D tapa los dos trozos de E y 29 columnas de H, que se han pintado para nada.',
        },
        {
          pieza: 'pantalla',
          texto: 'A es la última. Se han pintado 380 columnas en una imagen que tiene 320.',
        },
      ],
    },
    {
      id: 'de-cerca-a-lejos',
      titulo: 'De cerca a lejos, sin pintar dos veces',
      pasos: [
        {
          pieza: 'pantalla',
          texto: 'A es la más cercana. Llena 126 columnas, y se apunta que ya están llenas.',
        },
        { pieza: 'pantalla', texto: 'D llena desde ahí hasta la 258.' },
        { pieza: 'pantalla', texto: 'E cae entera en columnas llenas, así que no se pinta.' },
        { pieza: 'pantalla', texto: 'H llena las 62 que faltaban.' },
        {
          pieza: 'arbol',
          texto: 'Con la imagen llena se puede parar, y a la rama de delante de B ni siquiera se baja.',
        },
      ],
    },
    {
      id: 'empezar-por-e',
      titulo: 'Si se empieza por E',
      pasos: [
        {
          pieza: 'corte',
          texto: 'La recta de E no parte ninguna pared. Deja cuatro delante y tres detrás.',
        },
        {
          pieza: 'arbol',
          texto: 'Delante están las cuatro del pilar cuadrado, una debajo de otra.',
        },
        { pieza: 'arbol', texto: 'Detrás, F, G y H. Son ocho nodos en cinco niveles.' },
        { pieza: 'salida', texto: 'Desde la esquina salen en otro orden, A, D, C, B, E, H, G y F.' },
        { pieza: 'pantalla', texto: 'Y la imagen es la misma, sin una columna de diferencia.' },
      ],
    },
    {
      id: 'una-pared-que-se-mueve',
      titulo: 'A se corre y el árbol no se entera',
      pasos: [
        {
          pieza: 'mapa',
          texto: 'A se ha corrido seis a la derecha, hasta x = 8, y el árbol sigue siendo el de antes.',
        },
        { pieza: 'arbol', texto: 'En A la cuenta da 32, y sale la primera, como siempre.' },
        { pieza: 'pantalla', texto: 'Se ha pintado delante de D, que está más cerca que ella.' },
        {
          pieza: 'arbol',
          texto: 'Se hace otra vez el árbol. Ahora A deja tres delante y cuatro detrás.',
        },
        { pieza: 'pantalla', texto: 'D vuelve a tapar a A, que solo asoma 25 columnas.' },
      ],
    },
    {
      id: 'buscar-el-sitio',
      titulo: '¿En qué trozo de suelo está?',
      pasos: [
        {
          pieza: 'mapa',
          texto: 'El ojo está en (8, 4), entre los dos pilares. A da −24, y se baja por detrás.',
        },
        { pieza: 'mapa', texto: 'B da −8, y otra vez se baja por detrás.' },
        { pieza: 'mapa', texto: 'C da 8, así que se baja por delante, hacia el rombo.' },
        {
          pieza: 'arbol',
          texto: 'E da 2, y delante de E ya no hay nada. El ojo está en ese hueco.',
        },
      ],
    },
  ],
};

export default lamina;
