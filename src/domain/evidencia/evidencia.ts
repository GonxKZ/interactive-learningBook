/**
 * Evidencia: lo que el libro muestra porque ha ocurrido, no porque alguien lo haya escrito.
 * Ver docs/adr/0008-evidencia-generada.md
 */
import type { Cita, IdEjemplo, IdPieza, IdRayosX } from '../compartido/identificadores.ts';
import type { Elemento } from '../conexiones/conexiones.ts';
import type { CategoriaEpistemica } from '../epistemologia/categoria.ts';

// — Ejemplos ejecutables ————————————————————————————————————————————————————

/** Qué tiene que haber escrito el programa: un texto exacto en algún sitio, o una expresión regular. */
export type SalidaEsperada = { readonly contiene: string } | { readonly patron: string };

/**
 * Qué debe ocurrir al ejecutar un paso. Un programa deliberadamente incorrecto declara cómo falla:
 * si un día deja de fallar, el libro estaría enseñando algo falso y la comprobación lo avisa.
 */
export type Expectativa =
  | { readonly clase: 'exito'; readonly salida?: SalidaEsperada }
  /** Termina bien, pero el compilador ha avisado de algo. */
  | { readonly clase: 'avisa'; readonly diagnostico: string }
  | { readonly clase: 'no-compila'; readonly diagnostico: string }
  | { readonly clase: 'no-enlaza'; readonly diagnostico: string }
  | { readonly clase: 'termina-con'; readonly codigo: number; readonly salida?: SalidaEsperada }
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
  /** `null` si lo mató una señal. */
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

function coincide(esperada: SalidaEsperada | undefined, salida: string): boolean {
  if (esperada === undefined) return true;
  return 'contiene' in esperada
    ? salida.includes(esperada.contiene)
    : new RegExp(esperada.patron, 'mu').test(salida);
}

/** ¿Ha ocurrido lo que se esperaba? Sirve igual para un ejemplo que para la respuesta de un mito. */
export function cumple(expectativa: Expectativa, resultado: ResultadoDePaso): boolean {
  const { codigoDeSalida, senal, salida, errores } = resultado;
  // Cada herramienta elige por dónde habla: javac usa la salida de errores; mypy, la normal.
  const haDicho = (texto: string): boolean => errores.includes(texto) || salida.includes(texto);
  switch (expectativa.clase) {
    case 'exito':
      return codigoDeSalida === 0 && coincide(expectativa.salida, salida);
    case 'avisa':
      return codigoDeSalida === 0 && haDicho(expectativa.diagnostico);
    case 'no-compila':
    case 'no-enlaza':
      return codigoDeSalida !== 0 && senal === null && haDicho(expectativa.diagnostico);
    case 'termina-con':
      return codigoDeSalida === expectativa.codigo && coincide(expectativa.salida, salida);
    case 'muere-por':
      return senal === expectativa.senal;
    case 'detectado-por':
      return haDicho(expectativa.aviso);
  }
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

export interface HiloDeEjecucion {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly archivo: string;
  /** Línea que está a punto de ejecutar; `null` si está dentro de código ajeno o esperando. */
  readonly linea: number | null;
  readonly pila: readonly MarcoDeLlamada[];
}

/** Zona de memoria que no es la pila ni la dinámica: `.data`, `.bss`, `.rodata`, la de cada hilo. */
export interface RegionDeMemoria {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly queGuarda: string;
  readonly datos: readonly DatoEnMemoria[];
}

export interface BloqueDinamico {
  readonly id: IdPieza;
  readonly bytes: number;
  readonly estado: 'reservado' | 'liberado';
  readonly contenido: readonly DatoEnMemoria[];
}

export interface InstanteDeEjecucion {
  /** El que acaba de avanzar va primero. */
  readonly hilos: readonly [HiloDeEjecucion, ...HiloDeEjecucion[]];
  readonly regiones: readonly RegionDeMemoria[];
  readonly dinamica: readonly BloqueDinamico[];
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
  /** El código, tal como se escribe. */
  'fuente',
  /** Los símbolos en que lo parte el compilador y la regla gramatical que los une. */
  'gramatica',
  /** Qué exige la norma que signifique. */
  'semantica',
  /** El árbol sintáctico, con los tipos ya resueltos. */
  'arbol',
  /** La representación intermedia: LLVM IR, GIMPLE, bytecode, MIR o PTX. */
  'intermedia',
  'ensamblador',
  'bytes',
  /** Qué hace el procesador con esas instrucciones: puertos, latencias, dependencias. */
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
  /** Por dónde seguir bajando desde aquí: la lámina de esa unidad, el término, otro capítulo. */
  readonly sigueEn?: readonly Elemento[];
}

/** De dónde sale una capa: de una herramienta, o de un documento que alguien ha leído y explica. */
export type ProcedenciaDeCapa =
  | { readonly clase: 'generada'; readonly orden: string }
  | { readonly clase: 'explicada'; readonly categoria: CategoriaEpistemica; readonly cita: Cita };

export interface CapaDeRayosX {
  readonly id: string;
  readonly profundidad: Profundidad;
  /** Lo que la distingue de sus hermanas: «x86-64 · GCC 15.2 · -O2». */
  readonly variante: string;
  readonly gramatica: string;
  readonly procedencia: ProcedenciaDeCapa;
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
  /** El ejemplo cuyo programa mide: «cache/salto-de-linea». El resultado vive en su misma carpeta. */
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
