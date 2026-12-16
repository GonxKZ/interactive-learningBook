/**
 * Evidencia: lo que el libro muestra porque ha ocurrido, no porque alguien lo haya escrito.
 * Ver docs/adr/0008-evidencia-generada.md
 */
import type { IdPieza } from '../anatomia/relacion.ts';
import type { IdEjemplo, IdRayosX } from '../compartido/identificadores.ts';

// — Ejemplos ejecutables ————————————————————————————————————————————————————

/**
 * Qué debe ocurrir al ejecutar un paso. Un programa deliberadamente incorrecto declara cómo falla:
 * si un día deja de fallar, el libro estaría enseñando algo falso y la comprobación lo avisa.
 */
export type Expectativa =
  | { readonly clase: 'exito' }
  | { readonly clase: 'no-compila'; readonly diagnostico: string }
  | { readonly clase: 'no-enlaza'; readonly diagnostico: string }
  | { readonly clase: 'termina-con'; readonly codigo: number }
  | {
      readonly clase: 'muere-por';
      readonly senal: 'SIGSEGV' | 'SIGABRT' | 'SIGBUS' | 'SIGILL' | 'SIGFPE' | 'SIGTRAP';
    }
  | {
      readonly clase: 'detectado-por';
      readonly herramienta: 'address' | 'undefined' | 'thread' | 'memory' | 'leak' | 'valgrind' | 'miri';
      readonly aviso: string;
    };

export interface PasoDeEjemplo {
  readonly id: string;
  readonly titulo: string;
  readonly orden: string;
  readonly espera: Expectativa;
}

export interface ManifiestoDeEjemplo {
  readonly id: IdEjemplo;
  readonly titulo: string;
  readonly archivos: readonly [string, ...string[]];
  readonly pasos: readonly [PasoDeEjemplo, ...PasoDeEjemplo[]];
  /** Falso si la salida cambia en cada ejecución: direcciones, tiempos, orden entre hilos. */
  readonly determinista: boolean;
}

export interface ResultadoDePaso {
  readonly id: string;
  readonly orden: string;
  readonly codigoDeSalida: number | null;
  readonly senal: string | null;
  readonly salida: string;
  readonly errores: string;
}

export interface ResultadoDeEjemplo {
  readonly id: IdEjemplo;
  /** SHA-256 del manifiesto y de todas las fuentes, en orden. Si no coincide, el resultado es viejo. */
  readonly huella: string;
  readonly ejecutado: string;
  readonly herramientas: Readonly<Record<string, string>>;
  readonly pasos: readonly ResultadoDePaso[];
}

// — Ejecución paso a paso —————————————————————————————————————————————————————

/**
 * Un dato en memoria en un instante concreto de una ejecución real, observado con un depurador.
 * Es una pieza: tiene nombre, partes y, si es un puntero, una relación con aquello a lo que apunta.
 */
export interface DatoEnMemoria {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly tipo: string;
  /** Desplazamiento respecto al inicio de su región. Las direcciones absolutas cambian en cada ejecución. */
  readonly desplazamiento: number;
  readonly bytes: number;
  readonly valor: string;
  /** Contenido en hexadecimal, en el orden en que está en memoria; `null` si el lenguaje no lo expone. */
  readonly representacion: string | null;
  readonly partes: readonly DatoEnMemoria[];
  /** Pieza a la que apunta o se refiere, si lo hace. */
  readonly apuntaA: IdPieza | null;
  readonly estado: 'sin-inicializar' | 'vivo' | 'movido' | 'terminado';
}

export interface MarcoDeLlamada {
  readonly id: IdPieza;
  readonly funcion: string;
  readonly linea: number;
  readonly datos: readonly DatoEnMemoria[];
}

export interface BloqueDinamico {
  readonly id: IdPieza;
  readonly bytes: number;
  readonly estado: 'reservado' | 'liberado';
  readonly contenido: readonly DatoEnMemoria[];
}

export interface InstanteDeEjecucion {
  readonly archivo: string;
  /** Línea que está a punto de ejecutarse. */
  readonly linea: number;
  readonly pila: readonly MarcoDeLlamada[];
  readonly dinamica: readonly BloqueDinamico[];
  readonly globales: readonly DatoEnMemoria[];
  /** Todo lo que el programa ha escrito hasta ahora. */
  readonly salida: string;
  /** Explicación del autor para este instante, si la hay. */
  readonly comentario: string | null;
}

export interface Ejecucion {
  readonly id: IdEjemplo;
  readonly huella: string;
  readonly generado: string;
  readonly herramientas: Readonly<Record<string, string>>;
  readonly instantes: readonly [InstanteDeEjecucion, ...InstanteDeEjecucion[]];
}

// — Rayos X ————————————————————————————————————————————————————————————————

/** Las ocho profundidades a las que se puede mirar una misma construcción. */
export const PROFUNDIDADES = [
  'fuente',
  'gramatica',
  'semantica',
  'arbol',
  'intermedia',
  'ensamblador',
  'bytes',
  'maquina',
] as const;
export type Profundidad = (typeof PROFUNDIDADES)[number];

/** Trozo del código fuente, con líneas y columnas desde 1. El final no se incluye. */
export interface Tramo {
  readonly linea: number;
  readonly columna: number;
  readonly lineaFinal: number;
  readonly columnaFinal: number;
}

/**
 * Una línea de una capa y el código del que procede.
 *
 * El origen sale de la información de depuración que emite el propio compilador. Es lo que permite
 * señalar un símbolo de la fuente y ver encenderse su nodo, sus instrucciones y sus bytes.
 */
export interface LineaDeCapa {
  readonly texto: string;
  readonly origenes: readonly Tramo[];
  /** Explicación propia de esta línea, si la merece. */
  readonly nota?: string;
}

export interface CapaDeRayosX {
  readonly id: string;
  readonly profundidad: Profundidad;
  /** Lo que la distingue de sus hermanas: «x86-64 · GCC 15.2 · -O2». */
  readonly variante: string;
  readonly gramatica: string;
  readonly orden: string | null;
  readonly lineas: readonly LineaDeCapa[];
}

export interface RayosX {
  readonly id: IdRayosX;
  readonly huella: string;
  readonly generado: string;
  readonly herramientas: Readonly<Record<string, string>>;
  readonly capas: readonly CapaDeRayosX[];
}

// — Mediciones ———————————————————————————————————————————————————————————————

export interface EntornoDeMedicion {
  readonly procesador: string;
  readonly sistema: string;
  readonly compilador: string;
  readonly opciones: string;
  readonly aislamiento: string;
  /** Carga media del sistema al empezar: una máquina ocupada mide otra cosa. */
  readonly cargaInicial: number;
  readonly fecha: string;
}

export interface PuntoMedido {
  readonly x: number | string;
  /** Todas las repeticiones, sin filtrar. Los estadísticos se calculan; no se guardan. */
  readonly repeticiones: readonly [number, ...number[]];
}

export interface SerieMedida {
  readonly nombre: string;
  readonly puntos: readonly [PuntoMedido, ...PuntoMedido[]];
}

export interface Medicion {
  /** «v1-c12/salto-de-linea». */
  readonly id: IdEjemplo;
  readonly huella: string;
  readonly pregunta: string;
  readonly magnitud: string;
  readonly unidad: string;
  readonly variable: string;
  readonly entorno: EntornoDeMedicion;
  readonly series: readonly [SerieMedida, ...SerieMedida[]];
  /** Qué podría estar falseando el resultado y qué no permite concluir. */
  readonly amenazas: readonly [string, ...string[]];
}
