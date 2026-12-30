/** Datos de la mesa de traducción de direcciones. Las direcciones y las líneas de las tablas son `bigint`. */
import { REGLAS_HABITUALES } from './arquitecturas.ts';
import type {
  Acceso,
  BitsDePagina,
  Clase,
  Fallo,
  IdDeArquitectura,
  Modo,
  Permisos,
  Reglas,
} from './arquitecturas.ts';

/** Contenido de las tablas: marco de cada tabla → número de línea → sus 64 bits. Lo que falta vale cero. */
export type Tablas = Readonly<Record<string, Readonly<Record<string, bigint>>>>;

export interface Proceso {
  readonly nombre: string;
  /** Marco de su primera tabla. */
  readonly raiz: number;
  /** En AArch64, el de la primera tabla de la mitad alta. */
  readonly raizAlta?: number;
  /** El número con el que sus entradas se distinguen en la TLB. */
  readonly identificador: number;
}

/** Un marco con datos. */
export interface Marco {
  /** Procesos a los que se lo ha dado el sistema operativo. Vacío: está libre. */
  readonly de: readonly string[];
  readonly contenido: string;
}

export interface OrdenDeAcceso extends Acceso {
  readonly tipo: 'acceder';
  readonly nucleo: number;
  readonly direccion: bigint;
  /** Cómo se llama en el programa lo que hay ahí: «x», «lista[3]». */
  readonly variable?: string;
  /** Lo que se escribe, si es una escritura. */
  readonly valor?: string;
}

/** Lo que hace un núcleo: usar una dirección o mandar en las tablas y en su TLB. */
export type Orden =
  | OrdenDeAcceso
  | { readonly tipo: 'cambiar-de-proceso'; readonly nucleo: number; readonly proceso: string }
  /** El sistema operativo le quita una página al proceso que corre en el núcleo. */
  | { readonly tipo: 'quitar'; readonly nucleo: number; readonly direccion: bigint }
  /** El sistema operativo da el marco `marco`, que tiene que estar libre, a un proceso. */
  | {
      readonly tipo: 'dar';
      readonly nucleo: number;
      readonly proceso: string;
      readonly direccion: bigint;
      readonly marco: number;
      readonly contenido: string;
    }
  | { readonly tipo: 'vaciar'; readonly nucleo: number };

export interface ConfiguracionDeTraduccion {
  readonly arquitectura: IdDeArquitectura;
  readonly reglas: Reglas;
  readonly procesos: readonly Proceso[];
  readonly tablas: Tablas;
  readonly marcos: Readonly<Record<string, Marco>>;
  /** Qué proceso corre al empezar en cada núcleo. */
  readonly nucleos: readonly string[];
  /** Entradas de la TLB pequeña, de la grande y de la caché de niveles intermedios. Cero la quita. */
  readonly tlb1: number;
  readonly tlb2: number;
  readonly cacheDeNiveles: number;
  /** Las entradas de la TLB llevan el número de su proceso y sobreviven a los cambios de proceso. */
  readonly conIdentificador: boolean;
  /** Al quitar una página, el núcleo avisa a los demás y espera a que contesten antes de reutilizar el marco. */
  readonly avisar: boolean;
  /** Lo que va a pasar. Cada núcleo cumple las suyas en orden. */
  readonly guion: readonly Orden[];
  /** Si cada paso es una consulta o un acceso entero. */
  readonly detalle: 'consultas' | 'ordenes';
  /** Si de cada tabla se enseña la línea que se lee, bit a bit y con sus vecinas, o solo adónde lleva. */
  readonly tablasPorDentro: boolean;
  /** Lo que el lector puede cambiar tocándolo. */
  readonly seRetoca: 'nada' | 'direccion' | 'todo';
}

export interface EntradaDeTlb {
  /** Número de página: la dirección sin los bits del desplazamiento. */
  readonly pagina: bigint;
  readonly bits: BitsDePagina;
  readonly marco: number;
  readonly permisos: Permisos;
  readonly global: boolean;
  /** Si la tabla ya tiene encendido el bit de modificada. Si no, la primera escritura tiene que volver a ella. */
  readonly modificada: boolean;
  readonly identificador: number;
}

/** Una línea intermedia recordada: con ella el recorrido empieza más abajo. */
export interface NivelRecordado {
  /** Nivel de la línea recordada; el recorrido sigue en el siguiente. */
  readonly nivel: number;
  /** La dirección sin los bits que esa línea no mira. */
  readonly prefijo: bigint;
  readonly marco: number;
  readonly permisos: Permisos;
  readonly identificador: number;
}

/** Una línea leída durante un recorrido. */
export interface LineaLeida {
  readonly marco: number;
  readonly linea: number;
  readonly nivel: number;
}

export interface Traduccion {
  readonly marco: number;
  readonly bits: BitsDePagina;
  readonly fisica: bigint;
  /** Quién la sabía. */
  readonly por: 'tlb1' | 'tlb2' | 'tablas';
}

interface AccesoEnCurso {
  readonly tipo: 'acceder';
  readonly orden: OrdenDeAcceso;
  /** Lo que toca hacer. */
  readonly fase: 'tlb1' | 'tlb2' | 'niveles' | 'tabla' | 'dato';
  /** La tabla que toca mirar, si toca. */
  readonly nivel: number;
  readonly marco: number;
  readonly permisos: Permisos;
  readonly leidas: readonly LineaLeida[];
  readonly traduccion: Traduccion | null;
}

interface RetiradaEnCurso {
  readonly tipo: 'quitar';
  readonly orden: Extract<Orden, { tipo: 'quitar' }>;
  readonly fase: 'invalidar' | 'avisar' | 'esperar' | 'soltar';
  /** El marco que tenía la página, que queda libre al terminar. */
  readonly marco: number;
  readonly proceso: string;
}

export type Tarea = AccesoEnCurso | RetiradaEnCurso;

/** Un núcleo pide a otro que borre una página de su TLB. */
export interface Aviso {
  readonly de: number;
  readonly direccion: bigint;
  readonly proceso: string;
}

export interface Nucleo {
  readonly proceso: string;
  /** De la usada hace menos a la usada hace más. */
  readonly tlb1: readonly EntradaDeTlb[];
  readonly tlb2: readonly EntradaDeTlb[];
  readonly niveles: readonly NivelRecordado[];
  readonly tarea: Tarea | null;
  readonly avisos: readonly Aviso[];
  /** Cuántas de sus órdenes del guion ha empezado. */
  readonly empezadas: number;
}

/** Cómo acabó un acceso. */
export interface AccesoHecho {
  readonly nucleo: number;
  readonly proceso: string;
  readonly direccion: bigint;
  readonly clase: Clase;
  readonly modo: Modo;
  readonly variable: string | null;
  /** Líneas de las tablas que hubo que leer. */
  readonly lecturas: number;
  readonly leidas: readonly LineaLeida[];
  /** Las que se habrían leído sin recordar nada. */
  readonly sinAtajos: number;
  readonly por: 'tlb1' | 'tlb2' | 'tablas' | null;
  readonly fisica: bigint | null;
  /** Los bits de la dirección física que son desplazamiento, si ha llegado a una página. */
  readonly bits: BitsDePagina | null;
  readonly contenido: string | null;
  readonly fallo: Fallo | null;
  /** Llegó a un marco que ya no era de su proceso. */
  readonly ajeno: boolean;
}

export interface Cuentas {
  readonly accesos: number;
  readonly aciertosEnTlb1: number;
  readonly aciertosEnTlb2: number;
  readonly aciertosDeNiveles: number;
  readonly recorridos: number;
  readonly lecturasDeTablas: number;
  readonly datos: number;
  readonly excepciones: number;
  readonly avisos: number;
  readonly ajenos: number;
}

/** Quién usa la dirección que se está mirando, y para qué. */
export interface Mirada {
  readonly nucleo: number;
  /** Si no es el que corre en el núcleo: el sistema operativo da páginas a un proceso mientras corre otro. */
  readonly proceso: string | null;
  /** La usa, o la acaba de usar, para leer, escribir o ejecutar. */
  readonly enUnAcceso: boolean;
}

export interface EstadoDeTraduccion {
  readonly configuracion: ConfiguracionDeTraduccion;
  readonly tablas: Tablas;
  readonly marcos: Readonly<Record<string, Marco>>;
  readonly nucleos: readonly Nucleo[];
  /** La dirección que se está mirando: la última que se ha usado o la que ha escrito el lector. */
  readonly direccion: bigint;
  readonly mirada: Mirada;
  readonly hechos: readonly AccesoHecho[];
  readonly cuentas: Cuentas;
  /** El lector ha cambiado una línea a mano y nadie se lo ha dicho a las TLB. */
  readonly retocadas: boolean;
}

export type AccionDeTraduccion =
  /** El núcleo hace lo siguiente que tenga que hacer: una consulta, una lectura o empezar otra orden. */
  | { readonly tipo: 'paso'; readonly nucleo: number }
  /** El núcleo cumple su próxima orden de principio a fin, o termina la que tenga a medias. */
  | { readonly tipo: 'orden-entera'; readonly nucleo: number }
  | { readonly tipo: 'atender-aviso'; readonly nucleo: number }
  /** El lector manda algo a un núcleo que no esté haciendo nada. */
  | { readonly tipo: 'mandar'; readonly orden: Orden }
  | { readonly tipo: 'escribir-direccion'; readonly direccion: bigint }
  | { readonly tipo: 'cambiar-bit'; readonly bit: number }
  | {
      readonly tipo: 'cambiar-bit-de-linea';
      readonly marco: number;
      readonly linea: number;
      readonly bit: number;
    };

export type MotivoDeNoProceder =
  | 'nucleo-desconocido'
  | 'proceso-desconocido'
  | 'nada-que-hacer'
  | 'a-medias'
  | 'esperando'
  | 'sin-avisos'
  | 'ya-corre'
  | 'direccion-imposible'
  | 'bit-imposible'
  | 'sin-tabla'
  | 'sin-pagina'
  | 'marco-ocupado'
  | 'pagina-puesta';

/** Cuánto sabe un núcleo de las tablas sin tener que leerlas. */
export interface Recordado {
  /** Páginas distintas que hay en sus TLB. */
  readonly traducciones: number;
  /** Líneas de las tablas intermedias. */
  readonly lineas: number;
}

/** Dónde está la línea que se cuenta. */
interface DeLinea {
  readonly marco: number;
  readonly linea: number;
  readonly nivel: number;
}

type Ocurrido =
  | {
      readonly tipo: 'pide';
      readonly orden: OrdenDeAcceso;
      readonly proceso: string;
      readonly registro: string;
    }
  | {
      readonly tipo: 'tlb-acierta';
      readonly nucleo: number;
      readonly cual: 1 | 2;
      readonly direccion: bigint;
      readonly fisica: bigint;
      /** En la TLB pequeña ya estaba; a la grande hay que copiarla. */
      readonly copia: boolean;
    }
  | { readonly tipo: 'tlb-falla'; readonly nucleo: number; readonly cual: 1 | 2; readonly direccion: bigint }
  | { readonly tipo: 'limpia-en-tlb'; readonly nucleo: number; readonly direccion: bigint }
  | {
      readonly tipo: 'nivel-recordado';
      readonly nucleo: number;
      readonly nivel: string;
      readonly ahorradas: number;
      readonly marco: number;
    }
  | { readonly tipo: 'nivel-olvidado'; readonly nucleo: number }
  | (DeLinea & {
      readonly tipo: 'linea-lleva-a-tabla';
      readonly nucleo: number;
      readonly nombre: string;
      readonly siguiente: string;
      readonly hacia: number;
      /** Si, al acabar la acción, el núcleo recuerda tablas que antes no recordaba. */
      readonly recordada: boolean;
      readonly marcada: boolean;
      /** Si está en una tabla abierta. */
      readonly seVe: boolean;
    })
  | (DeLinea & {
      readonly tipo: 'linea-lleva-a-pagina';
      readonly nucleo: number;
      readonly nombre: string;
      readonly hacia: number;
      readonly bits: BitsDePagina;
      readonly fisica: bigint;
      readonly marcada: boolean;
      /** Si está en una tabla abierta. */
      readonly seVe: boolean;
      readonly enTlb: boolean;
    })
  | {
      readonly tipo: 'excepcion';
      readonly nucleo: number;
      readonly acceso: Acceso;
      readonly direccion: bigint;
      readonly fallo: Fallo;
      /** La línea culpable, si la hay. */
      readonly linea: (DeLinea & { readonly nombre: string }) | null;
      readonly recibe: string;
      readonly olvida: boolean;
      /** Lo ha prohibido un permiso viejo, recordado en la TLB o en una línea intermedia: las tablas ya dejan. */
      readonly yaSePermite: boolean;
    }
  | {
      readonly tipo: 'dato';
      readonly nucleo: number;
      readonly proceso: string;
      readonly acceso: Acceso;
      readonly fisica: bigint;
      readonly contenido: string | null;
      readonly lecturas: number;
      readonly ajeno: readonly string[] | null;
    }
  | {
      readonly tipo: 'cambia-de-proceso';
      readonly nucleo: number;
      readonly proceso: string;
      readonly registro: string;
      readonly marco: number;
      readonly olvida: Recordado;
      readonly queda: Recordado;
      readonly conIdentificador: boolean;
    }
  | (DeLinea & {
      readonly tipo: 'linea-borrada';
      readonly nucleo: number;
      readonly proceso: string;
      readonly direccion: bigint;
    })
  | {
      readonly tipo: 'invalida';
      readonly nucleo: number;
      readonly direccion: bigint;
      readonly instruccion: string;
      readonly estaba: boolean;
      readonly avisoDe: number | null;
    }
  | {
      readonly tipo: 'avisa';
      readonly nucleo: number;
      readonly a: readonly number[];
      readonly direccion: bigint;
    }
  | {
      readonly tipo: 'suelta';
      readonly nucleo: number;
      readonly marco: number;
      readonly avisando: boolean;
      /** Los otros procesos que tienen el mismo marco. */
      readonly quedan: readonly string[];
    }
  | (DeLinea & {
      readonly tipo: 'da';
      readonly nucleo: number;
      readonly proceso: string;
      readonly direccion: bigint;
      readonly hacia: number;
    })
  | { readonly tipo: 'vacia'; readonly nucleo: number; readonly olvida: Recordado }
  | { readonly tipo: 'direccion-escrita'; readonly direccion: bigint }
  | {
      readonly tipo: 'bit-cambiado';
      readonly bit: number;
      readonly direccion: bigint;
      /** El trozo de la dirección al que pertenece el bit y lo que vale ahora. */
      readonly trozo: { readonly id: string; readonly nombre: string; readonly valor: string };
      readonly canonica: boolean;
    }
  | (DeLinea & {
      readonly tipo: 'linea-retocada';
      readonly bit: number;
      readonly encendido: boolean;
      /** Si está en una tabla abierta. */
      readonly seVe: boolean;
    })
  | { readonly tipo: 'no-procede'; readonly motivo: MotivoDeNoProceder };

/** Un suceso y, si ocurrió dentro de una orden que se cumplió entera en un solo paso, que fue así. */
export type SucesoDeTraduccion = Ocurrido & { readonly deUnaVez?: boolean };

type Opcionales =
  | 'reglas'
  | 'tlb1'
  | 'tlb2'
  | 'cacheDeNiveles'
  | 'conIdentificador'
  | 'avisar'
  | 'detalle'
  | 'tablasPorDentro'
  | 'seRetoca'
  | 'arquitectura';

/** Completa lo que casi todas las escenas tienen en común. */
export function configurar(
  resto: Omit<ConfiguracionDeTraduccion, Opcionales> & Partial<Pick<ConfiguracionDeTraduccion, Opcionales>>,
): ConfiguracionDeTraduccion {
  return {
    arquitectura: 'x86-64',
    reglas: REGLAS_HABITUALES,
    tlb1: 4,
    tlb2: 8,
    cacheDeNiveles: 4,
    conIdentificador: true,
    avisar: true,
    detalle: 'consultas',
    tablasPorDentro: true,
    seRetoca: 'nada',
    ...resto,
  };
}
