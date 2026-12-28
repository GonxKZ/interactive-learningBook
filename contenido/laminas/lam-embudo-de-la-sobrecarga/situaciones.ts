/**
 * Qué funciones hay en cada situación, cómo llega el argumento a cada una y cuál se llama. Todas parten del mismo
 * programa y cambian una cosa. Están en `ejemplos/especializar-y-sobrecargar/embudo/situaciones.cpp`, compiladas con GCC
 * y con Clang, y lo que gana en cada una es lo que han llamado.
 */

/** Los cuatro sitios, en el orden en que se reúnen: dos en el espacio global y dos en `correo`. */
export const COLUMNAS = ['numero', 'texto', 'carta', 'copias'] as const;
export type Columna = (typeof COLUMNAS)[number];

/** Cuántas placas se ponen debajo. Cuantas más, menos hay que hacerle al argumento. */
export const PLACAS = {
  'puntos suspensivos': 1,
  'escrita por alguien': 2,
  conversion: 3,
  promocion: 4,
  coincide: 5,
} as const;
export type Manera = keyof typeof PLACAS;

type Renglones = readonly [string, string];

/** Lo que hay que hacerle a un argumento para que llegue a su parámetro. */
export interface Argumento {
  readonly dice: Renglones;
  readonly manera: Manera;
  /** También coincide, pero antes hay que añadirle un `const`. */
  readonly conAlgoMas?: true;
}

export interface Candidata {
  readonly firma: Renglones;
  /** Si se la ha encontrado y ha entrado en la lista. */
  readonly entra: boolean;
  /** Cómo le llega cada argumento o, si no puede recibirlos, por qué. */
  readonly recibe: readonly [Argumento, Argumento?] | Renglones;
}

/** Lo que se pregunta si los argumentos no deciden, por orden. */
export type Desempate = 'corriente' | 'particular' | 'exigente';

export interface Situacion {
  readonly llamada: string;
  readonly candidatas: Readonly<Record<Columna, Candidata>>;
  /** Las que llegan a la última fila: una si gana, varias si no hay manera de decidir y ninguna si nadie puede. */
  readonly llegan: readonly Columna[];
  readonly dice: Renglones;
  /** Qué pregunta lo ha decidido, si los argumentos no han bastado. */
  readonly decide?: Desempate;
  readonly prohibida?: true;
}

const una = (firma: Renglones, recibe: Candidata['recibe'], entra = true): Candidata => ({
  firma,
  recibe,
  entra,
});
const asi = (manera: Manera, ...dice: Renglones): Argumento => ({ dice, manera });

const ENVIAR_CARTA = ['enviar(Carta', 'const&)'] as const;
const ENVIAR_COPIAS = ['enviar(Carta', 'const&, int)'] as const;
const ENVIAR_TEXTO = ['enviar(string', 'const&)'] as const;
const ENVIAR_NUMERO = ['enviar', '(int)'] as const;
const LE_SOBRA = ['le sobra un', 'argumento'] as const;
const LE_FALTA = ['le falta un', 'argumento'] as const;
const NADIE_LA_BUSCA = ['no se ha', 'buscado'] as const;

/** `enviar(carta)`, con las cuatro del programa. */
export const LA_DEL_PAPEL: Situacion = {
  llamada: 'enviar(carta)',
  candidatas: {
    numero: una(ENVIAR_NUMERO, [asi('escrita por alguien', 'Carta a int', 'operator int')]),
    texto: una(ENVIAR_TEXTO, ['no hay camino', 'a un texto']),
    carta: una(ENVIAR_CARTA, [asi('coincide', 'ya es Carta', 'coincide')]),
    copias: una(ENVIAR_COPIAS, LE_FALTA),
  },
  llegan: ['carta'],
  dice: ['correo::enviar', '(Carta const&)'],
};
const { numero: LA_DE_NUMEROS, texto: LA_DE_TEXTOS, carta: LA_DE_CARTAS } = LA_DEL_PAPEL.candidatas;

/** Con lo que no es de `correo`, allí no se mira. */
const SIN_CORREO = {
  carta: una(ENVIAR_CARTA, NADIE_LA_BUSCA, false),
  copias: una(ENVIAR_COPIAS, NADIE_LA_BUSCA, false),
} as const;

/** Con una carta, lo mismo que en el papel menos la de textos, que es otra. */
const conOtra = (texto: Candidata): Situacion['candidatas'] => ({ ...LA_DEL_PAPEL.candidatas, texto });
const HAY_EMPATE = ['no compila:', 'hay empate'] as const;
const NO_HAY_NINGUNA = ['no compila:', 'no hay ninguna'] as const;

export const SITUACIONES = {
  'una-carta': LA_DEL_PAPEL,
  'con-copias': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar(carta, 3)',
    candidatas: {
      numero: una(ENVIAR_NUMERO, LE_SOBRA),
      texto: una(ENVIAR_TEXTO, LE_SOBRA),
      carta: una(ENVIAR_CARTA, LE_SOBRA),
      copias: una(ENVIAR_COPIAS, [asi('coincide', 'carta', 'igual'), asi('coincide', '3', 'igual')]),
    },
    llegan: ['copias'],
    dice: ['correo::enviar', '(Carta const&, int)'],
  },
  'con-un-siete': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar(7)',
    candidatas: {
      ...SIN_CORREO,
      numero: una(ENVIAR_NUMERO, [asi('coincide', 'ya es int', 'coincide')]),
      texto: LA_DE_TEXTOS,
    },
    llegan: ['numero'],
    dice: ['::enviar', '(int)'],
  },
  'con-un-texto': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar("hola")',
    candidatas: {
      ...SIN_CORREO,
      numero: una(ENVIAR_NUMERO, ['no hay camino', 'a un número']),
      texto: una(ENVIAR_TEXTO, [asi('escrita por alguien', 'se hace un', 'std::string')]),
    },
    llegan: ['texto'],
    dice: ['::enviar', '(string const&)'],
  },
  'con-un-bool': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar("hola")',
    candidatas: {
      ...SIN_CORREO,
      numero: una(['enviar', '(bool)'], [asi('conversion', 'puntero', 'a bool')]),
      texto: una(ENVIAR_TEXTO, [asi('escrita por alguien', 'se hace un', 'std::string')]),
    },
    llegan: ['numero'],
    dice: ['::enviar', '(bool)'],
  },
  'la-de-fuera': {
    ...LA_DEL_PAPEL,
    llamada: '::enviar(carta)',
    candidatas: { ...SIN_CORREO, numero: LA_DE_NUMEROS, texto: LA_DE_TEXTOS },
    llegan: ['numero'],
    dice: ['::enviar', '(int)'],
  },
  'con-explicit': {
    ...LA_DEL_PAPEL,
    llamada: '::enviar(carta)',
    candidatas: {
      ...SIN_CORREO,
      numero: una(ENVIAR_NUMERO, ['hay camino, pero', 'es explicit']),
      texto: LA_DE_TEXTOS,
    },
    llegan: [],
    dice: NO_HAY_NINGUNA,
  },
  'un-valor-por-defecto': {
    ...LA_DEL_PAPEL,
    candidatas: {
      ...LA_DEL_PAPEL.candidatas,
      copias: una(['enviar(Carta', 'const&, int = 1)'], [asi('coincide', 'ya es Carta', 'coincide')]),
    },
    llegan: ['carta', 'copias'],
    dice: HAY_EMPATE,
  },
  'cada-una-gana-en-uno': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar(carta, 2.5)',
    candidatas: {
      numero: una(
        ['enviar(int,', 'double)'],
        [asi('escrita por alguien', 'carta', 'a int'), asi('coincide', '2.5', 'igual')],
      ),
      texto: una(ENVIAR_TEXTO, LE_SOBRA),
      carta: una(ENVIAR_CARTA, LE_SOBRA),
      copias: una(ENVIAR_COPIAS, [asi('coincide', 'carta', 'igual'), asi('conversion', '2.5', 'a int')]),
    },
    llegan: ['numero', 'copias'],
    dice: HAY_EMPATE,
  },
  'nadie-puede': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar(carta, 2, 5)',
    candidatas: {
      numero: una(ENVIAR_NUMERO, ['le sobran dos', 'argumentos']),
      texto: una(ENVIAR_TEXTO, ['le sobran dos', 'argumentos']),
      carta: una(ENVIAR_CARTA, ['le sobran dos', 'argumentos']),
      copias: una(ENVIAR_COPIAS, LE_SOBRA),
    },
    llegan: [],
    dice: NO_HAY_NINGUNA,
  },
  'la-mejor-borrada': {
    ...LA_DEL_PAPEL,
    candidatas: {
      ...LA_DEL_PAPEL.candidatas,
      carta: { ...LA_DE_CARTAS, firma: ['enviar(Carta', 'const&) = delete'] },
    },
    prohibida: true,
  },
  'una-plantilla-que-empata': {
    ...LA_DEL_PAPEL,
    candidatas: conOtra(una(['enviar(T const&)', 'plantilla'], [asi('coincide', 'T es Carta', 'coincide')])),
    decide: 'corriente',
  },
  'una-plantilla-que-gana': {
    ...LA_DEL_PAPEL,
    candidatas: {
      ...conOtra(una(['enviar(T&)', 'plantilla'], [asi('coincide', 'T es Carta', 'coincide')])),
      carta: una(ENVIAR_CARTA, [{ ...asi('coincide', 'coincide, con', 'un const más'), conAlgoMas: true }]),
    },
    llegan: ['texto'],
    dice: ['::enviar(T&)', 'T es Carta'],
  },
  'una-postal': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar(postal)',
    candidatas: {
      ...conOtra(una(['enviar(T const&)', 'plantilla'], [asi('coincide', 'T es Postal', 'coincide')])),
      carta: una(ENVIAR_CARTA, [asi('conversion', 'de Postal', 'a su base')]),
    },
    llegan: ['texto'],
    dice: ['::enviar(T const&)', 'T es Postal'],
  },
  'dos-plantillas': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar(&carta)',
    candidatas: {
      numero: una(['enviar(T*)', 'plantilla'], [asi('coincide', 'T es Carta', 'coincide')]),
      texto: una(['enviar(T)', 'plantilla'], [asi('coincide', 'T es Carta*', 'coincide')]),
      carta: una(ENVIAR_CARTA, ['un puntero no', 'es una carta']),
      copias: una(ENVIAR_COPIAS, LE_FALTA),
    },
    llegan: ['numero'],
    decide: 'particular',
    dice: ['::enviar(T*)', 'T es Carta'],
  },
  'la-que-exige-mas': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar(7)',
    candidatas: {
      ...SIN_CORREO,
      numero: una(['enviar(T)', 'con T entero'], [asi('coincide', 'T es int', 'coincide')]),
      texto: una(['enviar(T)', 'plantilla'], [asi('coincide', 'T es int', 'coincide')]),
    },
    llegan: ['numero'],
    decide: 'exigente',
    dice: ['::enviar(T)', 'con T entero'],
  },
  'la-que-no-cumple': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar(2.5)',
    candidatas: {
      ...SIN_CORREO,
      numero: una(['enviar(T)', 'con T entero'], ['2.5 no es', 'un entero'], false),
      texto: una(['enviar(T)', 'plantilla'], [asi('coincide', 'T es double', 'coincide')]),
    },
    llegan: ['texto'],
    dice: ['::enviar(T)', 'T es double'],
  },
  'una-plantilla-que-no-entra': {
    ...LA_DEL_PAPEL,
    candidatas: conOtra(una(['enviar(vector<T>)', 'plantilla'], ['no sale', 'ninguna T'], false)),
  },
  'una-letra': {
    ...LA_DEL_PAPEL,
    llamada: "enviar('a')",
    candidatas: {
      ...SIN_CORREO,
      numero: una(ENVIAR_NUMERO, [asi('promocion', 'char a int', 'promoción')]),
      texto: una(['enviar', '(double)'], [asi('conversion', 'char a double', 'conversión')]),
    },
    llegan: ['numero'],
    dice: ['::enviar', '(int)'],
  },
  'un-long': {
    ...LA_DEL_PAPEL,
    llamada: 'enviar(7L)',
    candidatas: {
      ...SIN_CORREO,
      numero: una(ENVIAR_NUMERO, [asi('conversion', 'long a int', 'conversión')]),
      texto: una(['enviar', '(double)'], [asi('conversion', 'long a double', 'conversión')]),
    },
    llegan: ['numero', 'texto'],
    dice: HAY_EMPATE,
  },
  'con-puntos-suspensivos': {
    ...LA_DEL_PAPEL,
    candidatas: conOtra(una(['enviar', '(...)'], [asi('puntos suspensivos', 'sin mirar', 'qué le dan')])),
  },
} as const satisfies Readonly<Record<string, Situacion>>;
export type Cual = keyof typeof SITUACIONES;
