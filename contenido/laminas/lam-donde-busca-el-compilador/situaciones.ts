/**
 * Qué hay en cada sitio en cada una de las situaciones que se cuentan. Todas parten del mismo programa y cambian una
 * cosa. Están en `ejemplos/nombres-dependientes/alarma/situaciones.cpp`, compiladas con GCC y con Clang, y lo que se
 * llama en cada una es lo que han escrito.
 */

/** Una función que se puede encontrar: cómo se la nombra en la bandeja y qué pide. */
export interface Funcion {
  readonly nombre: string;
  readonly pide: string;
}

export type Terraza = 'bloque' | 'clase' | 'espacio' | 'global';
export type Cajon = 'suyo' | 'bases' | 'huecos' | 'amigas';

/** Lo que hay en una terraza con ese nombre. Una variable detiene la búsqueda igual que una función. */
export type EnLaTerraza = Funcion | 'variable' | 'se salta';

export interface EnElCajon {
  readonly rotulo: string;
  /** La función que hay, o lo que se dice cuando no la hay. */
  readonly halla: Funcion | 'no está' | 'no tiene' | 'ninguno' | 'no se ve';
}

export interface Situacion {
  readonly llamada: readonly [nombre: string, argumento: string];
  /** De dentro afuera. Donde no se dice nada, no está. */
  readonly terrazas: Readonly<Partial<Record<Terraza, EnLaTerraza>>>;
  /** Lo que ha dado la primera búsqueda, en dos renglones, y si deja hacer la segunda. */
  readonly da: readonly [string, string];
  readonly deja: boolean;
  readonly tipo: string;
  readonly cajones: Readonly<Record<Cajon, EnElCajon>>;
  /** La segunda que hay en la terraza en la que se para la primera búsqueda. Se recogen las dos. */
  readonly junto?: Funcion;
  /** De dónde salen las que valen para esta llamada. Si no hay ninguna, o hay dos iguales, el programa no compila. */
  readonly valen: readonly (Cajon | 'primera' | 'junto')[];
}

const DE_APP: Funcion = { nombre: 'app::avisar', pide: '(double)' };
const DE_FUERA: Funcion = { nombre: '::avisar', pide: '(int)' };
const DE_GEO: Funcion = { nombre: 'geo::avisar', pide: '(Punto)' };
const LA_AMIGA: Funcion = { nombre: 'la amiga', pide: '(Punto, int)' };

const DE_UN_PUNTO: Situacion['cajones'] = {
  suyo: { rotulo: 'geo', halla: DE_GEO },
  bases: { rotulo: 'sus bases', halla: 'no tiene' },
  huecos: { rotulo: 'entre < >', halla: 'no tiene' },
  amigas: { rotulo: 'sus amigas', halla: LA_AMIGA },
};
const DE_UN_INT: Situacion['cajones'] = {
  suyo: { rotulo: 'su espacio', halla: 'ninguno' },
  bases: { rotulo: 'sus bases', halla: 'no tiene' },
  huecos: { rotulo: 'entre < >', halla: 'no tiene' },
  amigas: { rotulo: 'sus amigas', halla: 'no tiene' },
};

const UNA_FUNCION = ['es una', 'función'] as const;

/** `avisar(p)`, con una función en `app`, otra en el global y dos en `geo`. */
export const EL_DEL_PAPEL: Situacion = {
  llamada: ['avisar', '(p)'],
  terrazas: { espacio: DE_APP, global: DE_FUERA },
  da: UNA_FUNCION,
  deja: true,
  tipo: 'geo::Punto',
  cajones: DE_UN_PUNTO,
  valen: ['suyo'],
};
/** La primera búsqueda da algo que no acepta un punto, y la segunda no se hace. */
const NO_VALE = { ...EL_DEL_PAPEL, deja: false, valen: [] } as const satisfies Situacion;
const CON_UN_SIETE = {
  ...EL_DEL_PAPEL,
  llamada: ['avisar', '(7)'],
  tipo: 'int',
  cajones: DE_UN_INT,
  valen: ['primera'],
} as const satisfies Situacion;

export const SITUACIONES = {
  'la-de-siempre': EL_DEL_PAPEL,
  'la-del-argumento': EL_DEL_PAPEL,
  'un-metodo-en-medio': {
    ...NO_VALE,
    terrazas: { ...EL_DEL_PAPEL.terrazas, clase: { nombre: 'Alarma::avisar', pide: '(int)' } },
    da: ['es un', 'método'],
  },
  'declarada-en-el-bloque': {
    ...NO_VALE,
    terrazas: { ...EL_DEL_PAPEL.terrazas, bloque: { nombre: 'la del bloque', pide: '(int)' } },
    da: ['es del', 'bloque'],
  },
  'una-variable-igual': {
    ...NO_VALE,
    terrazas: { ...EL_DEL_PAPEL.terrazas, bloque: 'variable' },
    da: ['es una', 'variable'],
  },
  'un-using-en-el-bloque': {
    ...EL_DEL_PAPEL,
    terrazas: { ...EL_DEL_PAPEL.terrazas, bloque: { nombre: 'lib::avisar', pide: '(char const*)' } },
  },
  'nadie-alrededor': { ...EL_DEL_PAPEL, terrazas: {}, da: ['no hay', 'nada'] },
  'nada-por-ningun-lado': { ...CON_UN_SIETE, terrazas: {}, da: ['no hay', 'nada'], valen: [] },
  'escrita-mas-abajo': { ...CON_UN_SIETE, terrazas: { global: DE_FUERA } },
  'la-base-que-depende-de-t': {
    ...CON_UN_SIETE,
    terrazas: { ...EL_DEL_PAPEL.terrazas, clase: 'se salta' },
  },
  'con-un-siete': CON_UN_SIETE,
  'dos-en-el-mismo-sitio': {
    ...CON_UN_SIETE,
    junto: { nombre: 'app::avisar', pide: '(int)' },
    valen: ['junto'],
  },
  'entre-parentesis': { ...NO_VALE, llamada: ['(avisar)', '(p)'], da: ['lleva', '( )'] },
  'la-de-su-base': {
    ...EL_DEL_PAPEL,
    cajones: {
      ...DE_UN_PUNTO,
      suyo: { rotulo: 'geo', halla: 'no está' },
      bases: { rotulo: 'sus bases', halla: { nombre: 'mapa::avisar', pide: '(Marca)' } },
    },
    valen: ['bases'],
  },
  'una-lista-de-puntos': {
    ...EL_DEL_PAPEL,
    llamada: ['avisar', '(v)'],
    tipo: 'vector<geo::Punto>',
    cajones: {
      suyo: { rotulo: 'std', halla: 'no está' },
      bases: { rotulo: 'sus bases', halla: 'no está' },
      huecos: { rotulo: 'entre < >', halla: { nombre: 'geo::avisar', pide: '(vector)' } },
      amigas: { rotulo: 'sus amigas', halla: LA_AMIGA },
    },
    valen: ['huecos'],
  },
  'con-el-apellido': {
    ...EL_DEL_PAPEL,
    llamada: ['geo::avisar', '(p)'],
    da: ['ya está', 'dicho'],
    deja: false,
    cajones: { ...DE_UN_PUNTO, amigas: { rotulo: 'sus amigas', halla: 'no se ve' } },
  },
  'dos-iguales': {
    ...EL_DEL_PAPEL,
    terrazas: { espacio: { nombre: 'app::avisar', pide: '(Punto)' }, global: DE_FUERA },
    valen: ['primera', 'suyo'],
  },
} as const satisfies Readonly<Record<string, Situacion>>;
export type Cual = keyof typeof SITUACIONES;
