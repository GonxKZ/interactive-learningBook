import type { Lamina } from '#dominio/anatomia/lamina.ts';

const bsp = (lugar: string) => ({ recurso: '15_lib_1997_abrash_gpbb_ch59_quake_bsp_trees', lugar });

const lamina: Lamina = {
  id: 'lam-arbol-bsp-de-un-mapa',
  titulo: 'Dos columnas, ocho paredes y diez nodos',
  pregunta: '¿Dónde está guardado el orden, si el árbol no sabe dónde está el ojo?',
  omite: [
    'Los nodos se han hecho en el orden en que están escritas las paredes. Un constructor de niveles prueba muchas antes de cada corte.',
    'DOOM no guarda las paredes en los nodos. Las deja en las hojas, que son trozos de suelo sin esquinas hacia dentro.',
    'No se ven las paredes que dan la espalda al ojo, que salen en el orden y no se pintan.',
  ],
  fuentes: [
    { recurso: '15_pap_1980_fuchs_kedem_naylor_bsp_visible_surface', lugar: '§1' },
    bsp('§ Building a BSP Tree'),
  ],
  piezas: [
    {
      id: 'ojo',
      padre: null,
      nombre: 'El ojo',
      categoria: 'ilustracion',
      queEs: 'Un punto del mapa, en (0, 0). Es desde donde se mira.',
      porQue: 'El orden de las paredes cambia al moverlo, y el árbol no.',
      sinElla: 'No habría lado del que empezar.',
      casos: [
        {
          cuando: 'Está en (0, 0)',
          pasa: 'Salen A, D, C, E, H, G, F, B, E y F.',
          recorrido: 'desde-la-esquina',
        },
        { cuando: 'Está en (16, 5)', pasa: 'Salen F, H, G, E, C, D, B, F, E y A.' },
      ],
    },
    {
      id: 'mapa',
      padre: null,
      nombre: 'El mapa',
      categoria: 'ilustracion',
      queEs: 'Ocho paredes vistas desde arriba. Son dos columnas, una derecha y otra torcida.',
      porQue:
        'Cada pared va de un punto a otro, y todas llegan del suelo al techo. Con el dibujo de la planta basta.',
      sinElla: 'No habría nada que cortar.',
      cabida: [{ cuantos: 8, de: 'paredes' }],
    },
    {
      id: 'derecha',
      padre: 'mapa',
      nombre: 'La columna derecha',
      categoria: 'ilustracion',
      queEs: 'Las paredes A, B, C y D, un cuadrado entre (2, 2) y (6, 6).',
      porQue: 'Sus cuatro rectas dejan fuera a toda la columna, y ninguna corta a las otras tres.',
      sinElla: 'No taparía a la otra columna.',
    },
    {
      id: 'torcida',
      padre: 'mapa',
      nombre: 'La columna torcida',
      categoria: 'ilustracion',
      queEs: 'Las paredes E, F, G y H, un rombo entre (9, 1) y (15, 7).',
      porQue: 'Está girada, y las rectas de la otra pasan por medio.',
      sinElla: 'No habría que partir nada.',
    },
    {
      id: 'pared-e',
      padre: 'torcida',
      nombre: 'La pared E',
      categoria: 'ilustracion',
      queEs: 'Va de (9, 4) a (12, 7).',
      porQue: 'La recta de B la cruza en (11, 6).',
      sinElla: 'El árbol tendría dos trozos menos.',
      casos: [
        { cuando: 'Se construye el nodo de B', pasa: 'Queda un trozo a cada lado, con la misma letra.' },
      ],
    },
    {
      id: 'corte',
      padre: null,
      nombre: 'La recta de B',
      categoria: 'ilustracion',
      queEs:
        'La línea por la que pasa la pared B, y = 6, alargada por los dos extremos hasta el borde del mapa.',
      porQue:
        'Divide en dos todo lo que queda. Lo que está a un lado no puede tapar a lo que está en el lado del ojo.',
      sinElla: 'No habría dos mitades que ordenar.',
      termino: 'arbol-bsp',
      cita: bsp('§ Building a BSP Tree'),
    },
    {
      id: 'trozo-lejos',
      padre: 'corte',
      nombre: 'E y F, por arriba',
      categoria: 'ilustracion',
      queEs: 'Los pedazos de E y de F que quedan al otro lado de la recta de B.',
      porQue: 'Están delante de B, y desde la esquina se ven después que ella.',
      sinElla: 'Faltaría la punta del rombo.',
    },
    {
      id: 'trozo-cerca',
      padre: 'corte',
      nombre: 'E y F, por abajo',
      categoria: 'ilustracion',
      queEs: 'Los pedazos que quedan en el lado del ojo.',
      porQue: 'Hay que pintarlos antes que B.',
      sinElla: 'Al rombo le faltaría casi toda la pared.',
    },
    {
      id: 'arbol',
      padre: null,
      nombre: 'El árbol',
      categoria: 'ilustracion',
      queEs: 'Diez nodos. Cada uno guarda una pared, o un trozo, y las dos ramas que salen de él.',
      porQue: 'Se construye una vez, y contesta para cualquier sitio.',
      sinElla: 'Habría que comparar cada pared con las demás en cada imagen.',
      cabida: [{ cuantos: 10, de: 'nodos' }],
      cita: bsp('§ Visibility Determination'),
    },
    {
      id: 'raiz',
      padre: 'arbol',
      nombre: 'La raíz, A',
      categoria: 'ilustracion',
      queEs: 'La primera pared de la lista. Por su recta se da el primer corte.',
      porQue: 'Alguna tiene que ser la primera. Aquí no se ha elegido.',
      sinElla: 'El árbol no tendría por dónde empezar.',
      casos: [{ cuando: 'Se elige bien', pasa: 'Hay menos trozos o menos niveles.' }],
    },
    {
      id: 'nodo-b',
      padre: 'arbol',
      nombre: 'El nodo de B',
      categoria: 'ilustracion',
      queEs: 'El segundo corte. Tiene cosas a los dos lados.',
      porQue: 'Es el que parte E y F.',
      sinElla: 'No habría que partir nada, y tampoco se sabría qué parte del rombo va antes.',
    },
    {
      id: 'delante',
      padre: 'arbol',
      nombre: 'La rama de delante',
      categoria: 'ilustracion',
      queEs: 'Lo que queda en el lado hacia el que mira la pared del nodo.',
      porQue: 'Si el ojo está ahí, se recorre antes.',
      sinElla: 'Se perdería media parte del mapa.',
    },
    {
      id: 'detras',
      padre: 'arbol',
      nombre: 'La rama de detrás',
      categoria: 'ilustracion',
      queEs: 'Lo que queda en el otro lado.',
      porQue: 'Si el ojo está ahí, es esta la que va antes.',
      sinElla: 'Se perdería la otra media.',
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'mapa',
      hacia: 'arbol',
      explicacion: 'Cada pared acaba en un nodo, y las que se parten, en dos.',
    },
    {
      tipo: 'controla',
      desde: 'ojo',
      hacia: 'raiz',
      explicacion: 'De qué lado de A está decide qué rama se recorre primero.',
    },
    {
      tipo: 'describe',
      desde: 'nodo-b',
      hacia: 'corte',
      explicacion: 'El nodo guarda la pared, y la pared da la recta.',
    },
    {
      tipo: 'transforma',
      desde: 'corte',
      hacia: 'pared-e',
      explicacion: 'La parte en dos por el punto (11, 6).',
    },
    {
      tipo: 'alimenta',
      desde: 'trozo-lejos',
      hacia: 'delante',
      explicacion: 'Cuelgan de la rama de delante de B.',
    },
    {
      tipo: 'alimenta',
      desde: 'trozo-cerca',
      hacia: 'detras',
      explicacion: 'Cuelgan de la rama de detrás de B, dentro de la de C.',
    },
    {
      tipo: 'precede',
      desde: 'derecha',
      hacia: 'torcida',
      explicacion: 'Desde la esquina, la columna derecha tapa parte de la otra.',
    },
  ],
  recorridos: [
    {
      id: 'desde-la-esquina',
      titulo: 'Con el ojo en (0, 0)',
      pasos: [
        { pieza: 'ojo', texto: 'Está a la izquierda de todo.' },
        { pieza: 'raiz', texto: 'Está delante de A, y delante no hay nada más. Sale A.' },
        {
          pieza: 'nodo-b',
          texto:
            'Se pasa a lo de detrás de A, y ahí el nodo es B. El ojo está por debajo de su recta, así que B espera.',
        },
        { pieza: 'derecha', texto: 'En la rama de detrás salen D y C.' },
        { pieza: 'trozo-cerca', texto: 'Después, el rombo por abajo: E, H, G y F.' },
        { pieza: 'corte', texto: 'Ahora sí sale B.' },
        { pieza: 'trozo-lejos', texto: 'Y al final, los otros pedazos de E y de F.' },
      ],
    },
    {
      id: 'partir-la-e',
      titulo: 'Cómo se parte la pared E',
      pasos: [
        {
          pieza: 'nodo-b',
          texto: 'Le llegan siete paredes. Una se la queda, y las otras seis hay que repartirlas.',
        },
        {
          pieza: 'corte',
          texto: 'Se mira de qué lado está cada extremo. El de (9, 4) da negativo y el de (12, 7), positivo.',
        },
        { pieza: 'pared-e', texto: 'Con un signo en cada punta, se corta donde vale 0, en (11, 6).' },
        { pieza: 'trozo-lejos', texto: 'De (11, 6) a (12, 7) va delante.' },
        { pieza: 'trozo-cerca', texto: 'De (9, 4) a (11, 6) va detrás.' },
      ],
    },
  ],
};

export default lamina;
