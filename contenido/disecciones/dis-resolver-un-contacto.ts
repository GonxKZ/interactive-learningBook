import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CATTO = '15_pap_2006_catto_sequential_impulses_gdc';

const texto = `void aplicar(std::vector<Disco>& pila, int i, double impulso) {
    pila[i].v += impulso * pila[i].w;
    if (i > 0) pila[i - 1].v -= impulso * pila[i - 1].w;
}

void resolver(std::vector<Disco>& pila, int i) {
    Disco& d = pila[i];
    double se_alejan = d.v - (i > 0 ? pila[i - 1].v : 0);
    double w = d.w + (i > 0 ? pila[i - 1].w : 0);

    double antes = d.suma;
    d.suma = std::max(antes - se_alejan / w, 0.0);
    aplicar(pila, i, d.suma - antes);
}
`;

const diseccion: Diseccion = {
  id: 'dis-resolver-un-contacto',
  titulo: 'Un golpe entre dos discos',
  pregunta: '¿Qué hace cada línea para que dos cuerpos que se acercan dejen de acercarse?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Mira lo deprisa que se alejan el disco y lo que tiene debajo. Calcula el golpe que deja esa velocidad en cero, súmalo a lo que llevaba el contacto sin dejar que el total sea negativo, y dale a cada disco lo que haya cambiado la suma.',
  tramos: {
    aplicar: [{ linea: 1, columna: 1, lineaFinal: 4, columnaFinal: 2 }],
    'aplicar/arriba': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 38 }],
    'aplicar/abajo': [{ linea: 3, columna: 16, lineaFinal: 3, columnaFinal: 57 }],
    'aplicar/suelo': [
      { linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 15 },
      { linea: 8, columna: 30, lineaFinal: 8, columnaFinal: 57 },
      { linea: 9, columna: 22, lineaFinal: 9, columnaFinal: 49 },
    ],
    velocidad: [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 58 }],
    masa: [{ linea: 9, columna: 5, lineaFinal: 9, columnaFinal: 50 }],
    golpe: [{ linea: 11, columna: 5, lineaFinal: 13, columnaFinal: 38 }],
    'golpe/antes': [{ linea: 11, columna: 5, lineaFinal: 11, columnaFinal: 27 }],
    'golpe/cuenta': [{ linea: 12, columna: 23, lineaFinal: 12, columnaFinal: 44 }],
    'golpe/tope': [{ linea: 12, columna: 14, lineaFinal: 12, columnaFinal: 50 }],
    'golpe/diferencia': [{ linea: 13, columna: 22, lineaFinal: 13, columnaFinal: 36 }],
  },
  piezas: [
    {
      id: 'velocidad',
      padre: null,
      nombre: 'A qué velocidad se separan',
      categoria: 'ilustracion',
      queEs: 'La velocidad del disco menos la de lo que tiene debajo. Es negativa si se están acercando.',
      porQue:
        'Un contacto no se fija en dónde están los cuerpos ni en lo deprisa que va cada uno. Lo que tiene que dejar en cero es esta diferencia.',
      detalle: [
        'Se vuelve a leer cada vez que toca este contacto, porque los demás han cambiado las velocidades entretanto.',
      ],
      cita: { recurso: CATTO, lugar: 'p. 20' },
    },
    {
      id: 'masa',
      padre: null,
      nombre: 'Lo fácil que es cambiarla',
      categoria: 'ilustracion',
      queEs: 'La suma de las dos masas dadas la vuelta. Es 1 partido por la masa efectiva.',
      porQue:
        'Un golpe de 1 hacia arriba en un disco y hacia abajo en el otro los separa a esta velocidad. Para deshacer la que llevan basta con dividir.',
      detalle: [
        'Si los discos pudieran girar, aquí se añadiría un sumando más por cada uno, con su inercia y con la distancia del contacto al centro.',
      ],
      termino: 'masa-efectiva',
      cita: { recurso: CATTO, lugar: 'p. 21' },
    },
    {
      id: 'golpe',
      padre: null,
      nombre: 'El golpe, acotado',
      categoria: 'ilustracion',
      queEs: 'Tres líneas que cambian lo que lleva empujado el contacto y dan solo la diferencia.',
      porQue: 'Un contacto empuja y no tira, y tiene que poder devolver lo que haya empujado de más.',
      termino: 'impulso-secuencial',
      cita: { recurso: CATTO, lugar: 'p. 32' },
    },
    {
      id: 'golpe/antes',
      padre: 'golpe',
      nombre: 'Lo que llevaba',
      categoria: 'ilustracion',
      queEs: 'Una copia de la suma antes de cambiarla.',
      porQue: 'Las velocidades ya cuentan con los golpes anteriores. Hay que dar solo lo nuevo.',
      sinElla: 'Se volvería a aplicar todo lo de las vueltas anteriores, y los discos saldrían despedidos.',
    },
    {
      id: 'golpe/cuenta',
      padre: 'golpe',
      nombre: 'La suma que haría falta',
      categoria: 'ilustracion',
      queEs: 'Lo que llevaba el contacto más el golpe que deja la velocidad en cero justo ahora.',
      porQue:
        'El signo menos hace que unos discos que se acercan reciban un golpe positivo. Si ya se están separando, este sumando es negativo y la suma baja.',
    },
    {
      id: 'golpe/tope',
      padre: 'golpe',
      nombre: 'El `std::max`',
      categoria: 'ilustracion',
      queEs: 'No deja que el total sea negativo.',
      porQue:
        'Está puesto en la suma. En cada golpe por separado haría que un contacto que se pasa no pudiera corregirse.',
      sinElla: 'Los discos estarían pegados, y al separarlos tirarían uno de otro.',
      cita: { recurso: CATTO, lugar: 'pp. 31 y 32' },
    },
    {
      id: 'golpe/diferencia',
      padre: 'golpe',
      nombre: 'Lo que se aplica',
      categoria: 'ilustracion',
      queEs: 'Lo que ha cambiado la suma en esta vuelta. Puede ser negativo.',
      porQue: 'Es la parte que las velocidades no tienen todavía.',
    },
    {
      id: 'aplicar',
      padre: null,
      nombre: '`aplicar`',
      categoria: 'ilustracion',
      queEs: 'Da el mismo golpe a los dos cuerpos, a cada uno en su sentido.',
      porQue:
        'Lo que gana uno en momento lo pierde el otro, y el total no cambia. Es la tercera ley de Newton escrita en dos líneas.',
      detalle: ['El arranque en caliente llama a esta misma función con la suma del paso anterior.'],
      cita: { recurso: CATTO, lugar: 'p. 19' },
    },
    {
      id: 'aplicar/arriba',
      padre: 'aplicar',
      nombre: 'El disco de arriba',
      categoria: 'ilustracion',
      queEs: 'Gana velocidad hacia arriba, tanta más cuanto menos pese.',
      porQue: '`w` es 1 partido por la masa, así que multiplicar por ella es dividir entre la masa.',
    },
    {
      id: 'aplicar/abajo',
      padre: 'aplicar',
      nombre: 'El de abajo',
      categoria: 'ilustracion',
      queEs: 'Recibe el golpe contrario.',
      porQue:
        'Por aquí se estropea el contacto que hay más abajo, que ya se había resuelto. Es la causa de que hagan falta varias vueltas.',
      sinElla: 'El disco de arriba se sostendría en el aire sin que lo notara nadie.',
    },
    {
      id: 'aplicar/suelo',
      padre: 'aplicar',
      nombre: 'El caso del suelo',
      categoria: 'ilustracion',
      queEs: 'Debajo del disco 0 no hay otro disco. El suelo no se mueve, y su velocidad y su `w` son 0.',
      porQue:
        'Aquí el suelo no está en el array. Un motor lo guarda como un cuerpo más con `w` a 0, y estas tres preguntas desaparecen.',
      cita: { recurso: CATTO, lugar: 'p. 50' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'velocidad',
      hacia: 'golpe/cuenta',
      explicacion: 'Cuanto más deprisa se acercan, mayor es el golpe.',
    },
    {
      tipo: 'alimenta',
      desde: 'masa',
      hacia: 'golpe/cuenta',
      explicacion: 'Con cuerpos más pesados, `w` es más pequeña y el golpe, más grande.',
    },
    {
      tipo: 'controla',
      desde: 'golpe/tope',
      hacia: 'golpe/diferencia',
      explicacion: 'Cuando el tope actúa, solo se devuelve lo que se había empujado.',
    },
    {
      tipo: 'alimenta',
      desde: 'golpe/diferencia',
      hacia: 'aplicar',
      explicacion: 'Es el número que recibe como `impulso`.',
    },
    {
      tipo: 'alimenta',
      desde: 'aplicar/arriba',
      hacia: 'velocidad',
      explicacion:
        'Cambia la velocidad del disco. La próxima vez que toque este contacto, aquí saldrá otra cosa.',
    },
    {
      tipo: 'invalida',
      desde: 'aplicar/abajo',
      hacia: 'velocidad',
      explicacion: 'Cambia también la velocidad que ya había arreglado el contacto de más abajo.',
    },
    {
      tipo: 'controla',
      desde: 'aplicar/suelo',
      hacia: 'masa',
      explicacion: 'Con el suelo debajo solo se cuenta la masa de un disco.',
    },
    {
      tipo: 'alimenta',
      desde: 'golpe/antes',
      hacia: 'golpe/diferencia',
      explicacion: 'Lo nuevo es la suma de ahora menos la de antes.',
    },
  ],
  recorridos: [
    {
      id: 'segunda-vuelta',
      titulo: 'El contacto del suelo, en la segunda vuelta de dos discos',
      pasos: [
        { pieza: 'velocidad', texto: 'El contacto de arriba ha hecho bajar otra vez al disco 0.' },
        { pieza: 'masa', texto: 'Debajo está el suelo, así que solo cuenta la masa del disco.' },
        { pieza: 'golpe/cuenta', texto: 'Llevaba 1 y hace falta medio más. Son 1,5.' },
        { pieza: 'golpe/tope', texto: 'Es positivo, y el tope no hace nada.' },
        { pieza: 'golpe/diferencia', texto: 'Se da solo el medio nuevo.' },
        { pieza: 'aplicar/arriba', texto: 'El disco 0 se para.' },
      ],
    },
  ],
  fuentes: [{ recurso: CATTO, lugar: 'pp. 19–21, 31 y 32' }],
};

export default diseccion;
