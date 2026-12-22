/**
 * Tipos de la mesa «cuatro maneras»: un mismo programa, escrito a la vez en varios lenguajes, y lo que
 * hace cada uno con la memoria que pide.
 *
 * El programa se describe una sola vez, con punteros que dicen qué relación tienen con su objeto. Cada
 * lenguaje lo ejecuta con sus reglas: en C todos son direcciones sin más; en C++ y en Rust hay dueños y
 * contadores; Python cuenta y además busca ciclos; Java solo busca lo que se alcanza.
 */

export type Lenguaje = 'c' | 'cpp' | 'java' | 'python' | 'rust';

/**
 * Qué relación tiene un puntero con su objeto. En C++: `unique_ptr`, `shared_ptr`, `weak_ptr` y `T*`. En
 * Rust: `Box`, `Rc`, `Weak` y `&T`.
 */
export type Vinculo = 'unico' | 'compartido' | 'debil' | 'prestado';

/** Un campo de la clase `Nodo`. Ningún campo guarda un puntero prestado. */
export interface CampoDeClase {
  readonly nombre: string;
  readonly vinculo: Exclude<Vinculo, 'prestado'>;
}

/** Una variable, `p`, o el campo del objeto al que lleva una variable, `p.izq`. */
export interface Lugar {
  readonly variable: string;
  readonly campo?: string;
}

/** Celdas de un nodo corriente: la cabecera, dos punteros y un dato. */
export const TAMANO = 4;

/** Cómo pasa un puntero de un sitio a otro. */
export type Paso =
  /** El dueño cambia: `std::move(p)`. */
  | 'mover'
  /** Otra copia que también manda: `q = p` con `shared_ptr`. */
  | 'compartir'
  /** Un puntero que mira sin sujetar: `weak_ptr`. */
  | 'observar'
  /** Una dirección sin más, que solo se guarda en una variable. */
  | 'prestar';

export type Instruccion =
  /** `{` */
  | { readonly tipo: 'abrir' }
  /** `}` */
  | { readonly tipo: 'cerrar' }
  | {
      readonly tipo: 'crear';
      /** Si ya existe, pierde lo que tuviera. */
      readonly variable: string;
      /** Nombre del objeto. Sirve para hablar de él: el programa no lo ve. */
      readonly objeto: string;
      readonly vinculo: 'unico' | 'compartido';
      /** En celdas. Si no se dice, `TAMANO`. */
      readonly tamano?: number;
      /** El objeto tiene abierto un archivo. */
      readonly archivo?: boolean;
    }
  | { readonly tipo: 'asignar'; readonly hacia: Lugar; readonly de: string; readonly paso: Paso }
  /** `p.reset()`, `p = null` o `drop(p)`. */
  | { readonly tipo: 'soltar'; readonly lugar: Lugar }
  /** Lee el objeto, si el puntero lleva a alguno. */
  | { readonly tipo: 'usar'; readonly lugar: Lugar }
  /** `free(p)`, que solo se escribe en C. */
  | { readonly tipo: 'liberar'; readonly lugar: Lugar }
  /** `System.gc()` y `gc.collect()`. */
  | { readonly tipo: 'recolectar' };

export interface Configuracion {
  /** En el orden en que se enseñan, sin repetir ninguno. */
  readonly lenguajes: readonly [Lenguaje, ...Lenguaje[]];
  readonly clase: readonly CampoDeClase[];
  /** El cuerpo de `main`. Al terminar se cierra su ámbito. */
  readonly programa: readonly Instruccion[];
  /** Si en C++ el objeto y sus contadores se piden juntos, como hace `make_shared`. Rust lo hace siempre. */
  readonly juntos?: boolean;
  /** Celdas que puede tener ocupadas cada programa a la vez. Sin límite si no se dice. */
  readonly memoria?: number;
  /** Archivos que puede tener abiertos cada programa a la vez. */
  readonly archivos?: number;
  /** Veces que el recolector de Java puede pasar sin que nadie lo llame. Ninguna si no se dice. */
  readonly recolecciones?: number;
}

export interface Puntero {
  readonly vinculo: Vinculo;
  readonly objeto: string;
}

export interface Variable {
  readonly nombre: string;
  readonly vinculo: Vinculo;
  readonly puntero: Puntero | null;
}

/** Las variables de un bloque, en el orden en que se declararon. */
export type Marco = readonly Variable[];

export interface Cuentas {
  readonly fuertes: number;
  /** Sin contar la que guardan entre todos los fuertes, igual que `Rc::weak_count`. */
  readonly debiles: number;
}

export interface Objeto {
  readonly id: string;
  readonly tamano: number;
  readonly archivo: 'sin-archivo' | 'abierto' | 'cerrado';
  readonly campos: readonly (Puntero | null)[];
  /** `null` si nadie lo cuenta. */
  readonly cuentas: Cuentas | null;
  /** Ya ha pasado su destructor, o su `free`: no se puede usar aunque todavía ocupe memoria. */
  readonly destruido: boolean;
  /** Si sus celdas siguen siendo suyas. */
  readonly ocupa: boolean;
  /** Si queda su bloque de control, cuando se pidió aparte. */
  readonly bloque: boolean;
}

/** Algo que a un lenguaje le falta por hacer antes de seguir con el programa. */
export type Tarea =
  /** Desaparece una variable del bloque que se cierra. */
  | { readonly tipo: 'variable'; readonly nombre: string }
  /** Desaparece el puntero que tenía un objeto destruido. */
  | { readonly tipo: 'campo'; readonly objeto: string; readonly campo: number }
  /** Se devuelve la memoria de un objeto ya destruido. */
  | { readonly tipo: 'liberar'; readonly objeto: string };

export type Fallo =
  | { readonly tipo: 'uso-despues-de-liberar'; readonly objeto: string }
  | { readonly tipo: 'liberado-dos-veces'; readonly objeto: string }
  | { readonly tipo: 'puntero-nulo'; readonly variable: string }
  | { readonly tipo: 'sin-memoria'; readonly objeto: string }
  | { readonly tipo: 'demasiados-archivos'; readonly objeto: string };

/** Lo que cuesta cada manera, en operaciones contadas. */
export interface Trabajo {
  readonly pedidas: number;
  readonly liberadas: number;
  readonly cambiosDeContador: number;
  /** Objetos por los que ha pasado un recolector. */
  readonly recorridos: number;
}

/** Cómo le va al programa en un lenguaje. */
export interface Ejecucion {
  readonly lenguaje: Lenguaje;
  /** El primero es el de `main`. */
  readonly marcos: readonly Marco[];
  readonly objetos: readonly Objeto[];
  /** Lo último de la lista es lo primero que se hace. */
  readonly pendientes: readonly Tarea[];
  /** Los que ya no puede alcanzar, según se han ido perdiendo. */
  readonly perdidos: readonly string[];
  readonly fallo: Fallo | null;
  readonly trabajo: Trabajo;
}

export type CodigoDeError = 'E0382' | 'E0505' | 'E0506' | 'E0597';

/** Un error que el compilador de Rust encuentra antes de ejecutar nada. */
export interface ErrorDeCompilacion {
  readonly codigo: CodigoDeError;
  /** Posición de la instrucción en la que falla. */
  readonly instruccion: number;
  readonly variable: string;
}

export interface Estado {
  readonly reglas: Omit<Configuracion, 'programa'>;
  /** Crece cuando el lector escribe una instrucción. */
  readonly programa: readonly Instruccion[];
  /** Posición de la instrucción que toca. Vale `programa.length` cuando falta cerrar `main`. */
  readonly siguiente: number;
  /** Ya no queda ningún lenguaje que pueda seguir. */
  readonly terminado: boolean;
  /** Una por lenguaje, en el orden de la configuración. */
  readonly ejecuciones: readonly Ejecucion[];
  /** Lo que dice `rustc`; vacío si el programa compila o si no se mira Rust. */
  readonly errores: readonly ErrorDeCompilacion[];
  /** Veces que el recolector de Java ha pasado por su cuenta. */
  readonly espontaneas: number;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  /** Ejecuta la instrucción que toca, o la que está a medias, hasta que no queda nada pendiente. */
  | { readonly tipo: 'instruccion-entera' }
  /** El recolector de Java pasa ahora, sin que nadie lo llame. */
  | { readonly tipo: 'pasa-el-recolector' }
  /** El lector escribe una instrucción en este punto del programa, y se ejecuta ya. */
  | { readonly tipo: 'escribir'; readonly instruccion: Instruccion };

export type Motivo =
  | { readonly tipo: 'programa-terminado' }
  | { readonly tipo: 'instruccion-a-medias' }
  | { readonly tipo: 'sin-recolector-propio' }
  | { readonly tipo: 'variable-desconocida'; readonly variable: string }
  | { readonly tipo: 'campo-desconocido'; readonly campo: string }
  | { readonly tipo: 'nombre-raro'; readonly nombre: string }
  | { readonly tipo: 'nombre-ocupado'; readonly nombre: string }
  | { readonly tipo: 'tamano-imposible'; readonly tamano: number }
  | { readonly tipo: 'a-si-mismo'; readonly variable: string }
  /** `paso` no se puede dar desde un puntero de ese tipo. */
  | {
      readonly tipo: 'no-se-puede';
      readonly paso: Paso;
      readonly variable: string;
      readonly vinculo: Vinculo;
    }
  | { readonly tipo: 'no-se-guarda-prestado' }
  /** A través de un puntero débil no se llega a los campos: antes hay que comprobar que el objeto sigue. */
  | { readonly tipo: 'hay-que-comprobar'; readonly variable: string }
  | { readonly tipo: 'otro-vinculo'; readonly hacia: Lugar; readonly tiene: Vinculo; readonly llega: Vinculo }
  /** Un puntero prestado no sujeta nada. */
  | { readonly tipo: 'nada-que-soltar'; readonly variable: string }
  | { readonly tipo: 'nada-que-cerrar' }
  /** Con esa instrucción en medio, otra de las que siguen deja de tener sentido. */
  | { readonly tipo: 'estropea-lo-que-sigue'; readonly numero: number };

export type PorQueRecolecta = 'llamada' | 'falta-memoria' | 'por-su-cuenta';

export type ComoApunta =
  /** La misma dirección en dos sitios. */
  | 'copia'
  /** Una referencia débil. */
  | 'mira'
  /** `T*` o `&T`. */
  | 'presta'
  /** Los dos compartían ya el objeto. */
  | 'ya-estaba';

/** Lo que ocurre dentro de un lenguaje. */
export type Hecho =
  /** Otro puntero lleva al objeto sin que nadie lo apunte en un contador. */
  | {
      readonly tipo: 'apunta';
      readonly lugar: Lugar;
      readonly de: string;
      readonly objeto: string;
      readonly como: ComoApunta;
    }
  /** Un puntero que nadie cuenta deja de llevar al objeto. */
  | { readonly tipo: 'deja'; readonly objeto: string; readonly por: string }
  | { readonly tipo: 'cambia-de-dueno'; readonly objeto: string; readonly de: string; readonly a: Lugar }
  | {
      readonly tipo: 'cuenta';
      readonly objeto: string;
      readonly cual: 'fuertes' | 'debiles';
      readonly cambio: 1 | -1;
      readonly queda: number;
      /** De dónde sale o a dónde llega el puntero: «p», «a.izq». */
      readonly por: string;
    }
  | { readonly tipo: 'destruye'; readonly objeto: string; readonly cierra: boolean }
  /** `archivo` si lo tenía abierto y nadie lo ha cerrado. */
  | { readonly tipo: 'libera'; readonly objeto: string; readonly tamano: number; readonly archivo: boolean }
  /** El destructor ya ha pasado, pero alguien que mira retiene la memoria. */
  | { readonly tipo: 'retiene'; readonly objeto: string; readonly debiles: number }
  | { readonly tipo: 'libera-el-bloque'; readonly objeto: string }
  | { readonly tipo: 'lee'; readonly objeto: string }
  | { readonly tipo: 'lee-nada'; readonly lugar: Lugar }
  /** Ya no hay manera de llegar a ellos. */
  | { readonly tipo: 'se-pierden'; readonly objetos: readonly string[] }
  | {
      readonly tipo: 'recolecta';
      readonly motivo: PorQueRecolecta;
      readonly liberados: readonly string[];
      readonly cierra: readonly string[];
      readonly recorridos: number;
    }
  | { readonly tipo: 'falla'; readonly fallo: Fallo };

export type Suceso =
  | { readonly tipo: 'no-procede'; readonly motivo: Motivo }
  | { readonly tipo: 'ejecuta'; readonly instruccion: Instruccion; readonly numero: number }
  | { readonly tipo: 'cierra-main' }
  | { readonly tipo: 'compila'; readonly errores: readonly ErrorDeCompilacion[] }
  /** Lo mismo en todos los lenguajes de la lista, con las piezas que han cambiado por ello. */
  | {
      readonly tipo: 'hecho';
      readonly lenguajes: readonly Lenguaje[];
      readonly hecho: Hecho;
      readonly piezas: readonly string[];
    }
  | {
      readonly tipo: 'balance';
      readonly lenguajes: readonly Lenguaje[];
      /** Lo que sigue ocupando memoria cuando `main` acaba. */
      readonly quedan: readonly string[];
      readonly abiertos: readonly string[];
    };
