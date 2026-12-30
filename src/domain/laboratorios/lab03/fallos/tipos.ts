/** Datos de la mesa de fallos de página. Una página se nombra por su número: la dirección entre 4096. */

export interface Region {
  /** Única dentro del proceso: «pila», «datos», «biblioteca». */
  readonly nombre: string;
  /** Primera página. */
  readonly inicio: number;
  readonly paginas: number;
  /** De dónde sale lo que hay: de ninguna parte, o de un archivo a partir de una de sus páginas. */
  readonly archivo: { readonly nombre: string; readonly desde: number } | null;
  /** Lo que se escribe lo ven los demás (MAP_SHARED) o es una copia privada (MAP_PRIVATE). */
  readonly compartida: boolean;
  readonly escribir: boolean;
}

/** Una región ya reservada. */
export interface RegionReservada extends Region {
  /**
   * Con qué objeto de la caché de páginas se llena. La memoria anónima compartida también tiene uno: para
   * Linux es un archivo que solo existe en la RAM.
   */
  readonly objeto: string | null;
  /** Ya ha tenido páginas propias. Solo entonces `fork` copia sus líneas; si no, el hijo las vuelve a buscar. */
  readonly conPropias: boolean;
}

/** Lo que dice la tabla de páginas de una página que se puede usar. */
export interface Enchufe {
  /** `null` es la página de ceros, que es de todos y de nadie. */
  readonly marco: number | null;
  readonly escribible: boolean;
}

export type Senal = 'SIGSEGV' | 'SIGBUS' | 'SIGKILL';

export interface Proceso {
  readonly nombre: string;
  readonly regiones: readonly RegionReservada[];
  readonly tabla: Readonly<Record<string, Enchufe>>;
  readonly menores: number;
  readonly mayores: number;
  /** Páginas que hubo que copiar porque las tenía alguien más. */
  readonly copias: number;
  readonly senal: Senal | null;
}

export interface Marco {
  readonly contenido: string;
  /** De qué página de qué objeto es, si está en la caché de páginas. */
  readonly cache: { readonly objeto: string; readonly pagina: number } | null;
  /** Tiene algo que el disco todavía no sabe. */
  readonly sucio: boolean;
}

export interface Archivo {
  readonly nombre: string;
  /** Lo que hay en cada una de sus páginas. */
  readonly paginas: readonly string[];
  /** Páginas que ya están en la memoria al empezar, porque alguien las ha usado antes. */
  readonly enMemoria?: readonly number[];
}

export type Orden =
  | { readonly tipo: 'reservar'; readonly proceso: string; readonly region: Region }
  | { readonly tipo: 'leer'; readonly proceso: string; readonly pagina: number }
  | {
      readonly tipo: 'escribir';
      readonly proceso: string;
      readonly pagina: number;
      readonly contenido: string;
    }
  | { readonly tipo: 'fork'; readonly proceso: string; readonly hijo: string }
  | { readonly tipo: 'olvidar'; readonly proceso: string; readonly pagina: number; readonly cuantas: number }
  | { readonly tipo: 'soltar'; readonly proceso: string; readonly region: string }
  | { readonly tipo: 'terminar'; readonly proceso: string }
  /** Otro programa lee una página del archivo con `read`, y la deja en la caché de páginas. */
  | { readonly tipo: 'leer-de-fuera'; readonly archivo: string; readonly pagina: number };
export type OrdenDeAcceso = Extract<Orden, { tipo: 'leer' | 'escribir' }>;

/** Qué se le contesta a un `mmap` que pide más de lo que hay (vm.overcommit_memory). */
export type Compromiso = 'segun' | 'siempre' | 'nunca';

export interface ConfiguracionDeFallos {
  readonly marcos: number;
  readonly archivos: readonly Archivo[];
  readonly procesos: readonly string[];
  readonly guion: readonly Orden[];
  readonly compromiso: Compromiso;
  /** Cuántas páginas mira Linux alrededor de la que falla, por si puede enchufar también las vecinas. */
  readonly alrededor: number;
  /** `fork` copia solo las tablas y cada página al escribir en ella, o lo copia todo en el momento. */
  readonly fork: 'al-escribir' | 'todo';
  /** Al copiar las tablas, `fork` quita el permiso de escritura. Sin eso, padre e hijo se pisan. */
  readonly protegerAlCopiar: boolean;
  readonly detalle: 'pasos' | 'ordenes';
  /** El lector puede escribir, devolver páginas, crear hijos y terminar procesos por su cuenta. */
  readonly mandaElLector: boolean;
}

/** De dónde sale el marco con el que se atiende un fallo. */
export type Origen = 'ceros-prestada' | 'a-cero' | 'copia' | 'propia' | 'cache' | 'disco';

export interface Fallo {
  readonly orden: OrdenDeAcceso;
  /** Lo que toca hacer. */
  readonly fase: 'region' | 'marco' | 'enchufar' | 'repetir';
  readonly origen: Origen | null;
  /** El marco conseguido; `null` si todavía no hay o si es la página de ceros. */
  readonly marco: number | null;
  /** La página estaba, pero no se podía escribir en ella. */
  readonly porPermiso: boolean;
}

export interface Cuentas {
  readonly accesos: number;
  readonly menores: number;
  readonly mayores: number;
  readonly copias: number;
  readonly lecturasDeDisco: number;
  readonly escriturasEnDisco: number;
  readonly aCero: number;
}

/** Cómo acabó un acceso. */
export interface AccesoHecho {
  readonly proceso: string;
  readonly pagina: number;
  readonly clase: 'leer' | 'escribir';
  /** Lo leído, o lo que quedó escrito; `null` si no se pudo. */
  readonly contenido: string | null;
  readonly fallo: 'menor' | 'mayor' | null;
  readonly origen: Origen | null;
  readonly senal: Senal | null;
}

export interface EstadoDeFallos {
  readonly configuracion: ConfiguracionDeFallos;
  readonly procesos: readonly Proceso[];
  readonly marcos: readonly (Marco | null)[];
  /** La caché de páginas: objeto → página → marco. */
  readonly cache: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** Lo que hay en el disco: archivo → página → contenido. */
  readonly disco: Readonly<Record<string, readonly string[]>>;
  readonly empezadas: number;
  readonly enCurso: Fallo | null;
  readonly hechos: readonly AccesoHecho[];
  readonly cuentas: Cuentas;
  /** Cuántas regiones anónimas compartidas se han creado: les da nombre. */
  readonly creadas: number;
}

export type AccionDeFallos =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'orden-entera' }
  | { readonly tipo: 'mandar'; readonly orden: Orden };

export type MotivoDeNoProceder =
  | 'nada-que-hacer'
  | 'a-medias'
  | 'proceso-desconocido'
  | 'proceso-terminado'
  | 'nombre-usado'
  | 'nombre-imposible'
  | 'region-desconocida'
  | 'region-imposible'
  | 'region-encima'
  | 'pagina-imposible'
  | 'archivo-desconocido';

/** Una página con lo que hace falta para nombrarla. */
export interface PaginaNombrada {
  readonly proceso: string;
  readonly pagina: number;
  /** La región a la que pertenece y qué número hace dentro de ella, si es de alguna. */
  readonly en: { readonly region: string; readonly indice: number } | null;
}

type Ocurrido =
  | {
      readonly tipo: 'reserva';
      readonly proceso: string;
      readonly region: Region;
      readonly comprometidas: number;
    }
  | {
      readonly tipo: 'sin-compromiso';
      readonly proceso: string;
      readonly paginas: number;
      /** Lo que ya se había prometido antes; `null` si en este modo no se mira. */
      readonly prometidas: number | null;
      readonly limite: number;
      readonly para: 'mmap' | 'fork';
    }
  | {
      /** `fork` tenía que copiarlo todo y no hay bastantes marcos. */
      readonly tipo: 'fork-sin-sitio';
      readonly proceso: string;
      readonly hacenFalta: number;
      readonly hay: number;
    }
  | {
      readonly tipo: 'acceso-directo';
      readonly pagina: PaginaNombrada;
      readonly clase: 'leer' | 'escribir';
      readonly marco: number | null;
      readonly contenido: string;
      readonly trasFallo: boolean;
      /** Lo escrito cambia lo que se ve en el marco. */
      readonly cambia: boolean;
    }
  | {
      readonly tipo: 'falla';
      readonly pagina: PaginaNombrada;
      readonly clase: 'leer' | 'escribir';
      readonly porPermiso: boolean;
    }
  | {
      readonly tipo: 'region-encontrada';
      readonly pagina: PaginaNombrada;
      readonly que: Origen;
      readonly porPermiso: boolean;
      /** Lo que se va a usar o a copiar es una página de un archivo que ya está en la memoria. */
      readonly deArchivo: boolean;
    }
  | {
      readonly tipo: 'senal';
      readonly pagina: PaginaNombrada;
      readonly clase: 'leer' | 'escribir';
      readonly senal: Senal;
      readonly porque: 'sin-region' | 'solo-lectura' | 'fuera-del-archivo';
    }
  | {
      readonly tipo: 'marco-conseguido';
      readonly pagina: PaginaNombrada;
      readonly origen: Origen;
      readonly marco: number | null;
      readonly desde: number | null;
      readonly delArchivo: { readonly nombre: string; readonly pagina: number } | null;
    }
  | {
      readonly tipo: 'enchufa';
      readonly pagina: PaginaNombrada;
      readonly marco: number | null;
      readonly escribible: boolean;
      readonly mayor: boolean;
      readonly vecinas: readonly PaginaNombrada[];
    }
  | {
      readonly tipo: 'bifurca';
      readonly proceso: string;
      readonly hijo: string;
      /** Páginas que ya tienen su copia en un marco nuevo. */
      readonly copiadas: number;
      /** Marcos que usan los dos desde ahora. */
      readonly compartidas: number;
      /** Páginas en las que ninguno de los dos puede escribir ya sin fallar. */
      readonly protegidas: number;
      /** Regiones del padre con páginas en su tabla que no se apuntan en la del hijo. */
      readonly sinApuntar: readonly string[];
    }
  | {
      readonly tipo: 'olvida';
      readonly pagina: PaginaNombrada;
      readonly cuantas: number;
      /** Las que estaban en la tabla de páginas y ya no están. */
      readonly quitadas: readonly PaginaNombrada[];
      readonly libres: readonly number[];
    }
  | {
      readonly tipo: 'suelta';
      readonly proceso: string;
      readonly region: string;
      readonly libres: readonly number[];
    }
  | { readonly tipo: 'termina'; readonly proceso: string; readonly libres: readonly number[] }
  | {
      readonly tipo: 'recupera';
      readonly marco: number;
      readonly archivo: string;
      readonly pagina: number;
      /** Tenía algo que el disco no sabía, y ha habido que escribirlo antes. */
      readonly guardada: boolean;
    }
  | {
      readonly tipo: 'sin-marcos';
      readonly victima: string;
      readonly residentes: number;
      readonly libres: readonly number[];
    }
  | {
      readonly tipo: 'lee-de-fuera';
      readonly archivo: string;
      readonly pagina: number;
      readonly marco: number;
      readonly estaba: boolean;
    }
  | { readonly tipo: 'no-procede'; readonly motivo: MotivoDeNoProceder };

/** Un suceso y, si ocurrió dentro de una orden que se cumplió entera en un solo paso, que fue así. */
export type SucesoDeFallos = Ocurrido & { readonly deUnaVez?: boolean };

export const MARCOS_MAXIMOS = 64;
export const PAGINAS_MAXIMAS_POR_REGION = 4096;
/**
 * La página más alta de un proceso en x86-64 con cuatro niveles. De sus 2³⁵ páginas, Linux no deja usar la última, la
 * que empieza en 0x7ffffffff000.
 */
export const PAGINA_MAXIMA = 2 ** 35 - 2;

type Opcionales =
  | 'marcos'
  | 'archivos'
  | 'compromiso'
  | 'alrededor'
  | 'fork'
  | 'protegerAlCopiar'
  | 'detalle'
  | 'mandaElLector';

export function configurar(
  resto: Omit<ConfiguracionDeFallos, Opcionales> & Partial<Pick<ConfiguracionDeFallos, Opcionales>>,
): ConfiguracionDeFallos {
  return {
    marcos: 16,
    archivos: [],
    compromiso: 'segun',
    alrededor: 16,
    fork: 'al-escribir',
    protegerAlCopiar: true,
    detalle: 'pasos',
    mandaElLector: false,
    ...resto,
  };
}
