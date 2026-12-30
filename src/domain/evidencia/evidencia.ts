/**
 * Evidencia: lo que el libro muestra porque ha ocurrido, no porque alguien lo haya escrito.
 * Ver docs/adr/0008-evidencia-generada.md
 */
import type { Cita, IdEjemplo, IdPieza, IdRayosX } from '../compartido/identificadores.ts';
import type { Elemento } from '../conexiones/conexiones.ts';
import type { CategoriaEpistemica } from '../epistemologia/categoria.ts';

// — Ejemplos ejecutables ————————————————————————————————————————————————————

/**
 * Qué tiene que haber escrito el programa: un texto que aparece entero, o una expresión regular.
 * «intentos 2» no aparece en «intentos 29», ni en «intentos 2,5».
 */
export type SalidaEsperada = { readonly contiene: string } | { readonly patron: string };

/** Programas que vigilan a otro mientras se ejecuta y avisan de lo que hace mal. */
export const DETECTORES = ['address', 'undefined', 'thread', 'memory', 'leak', 'valgrind', 'miri'] as const;
export type Detector = (typeof DETECTORES)[number];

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
  | { readonly clase: 'detectado-por'; readonly herramienta: Detector; readonly aviso: string };

/**
 * Lo que se le deja gastar a un paso. Un programa que se cuelga, se come la memoria o lanza procesos
 * sin fin se corta ahí y el paso falla. Lo que no se diga queda en su valor por omisión.
 */
export interface LimitesDePaso {
  /** Segundos de reloj. Por omisión, 120. */
  readonly segundos?: number;
  /** MiB de memoria, contando la de los archivos temporales. Por omisión, 2.048. */
  readonly memoriaMiB?: number;
}

export interface PasoDeEjemplo {
  readonly id: string;
  readonly titulo: string;
  /** Se ejecuta con `bash -c` en la carpeta del ejemplo, después de los pasos anteriores. */
  readonly orden: string;
  readonly espera: Expectativa;
  readonly limites?: LimitesDePaso;
}

/** Lenguajes cuyos programas se pueden seguir línea a línea con un depurador. */
export const LENGUAJES_OBSERVABLES = ['c', 'cpp', 'rust', 'python', 'java'] as const;
export type LenguajeObservable = (typeof LENGUAJES_OBSERVABLES)[number];

/** Explicación del autor para los instantes en que el programa está en una línea concreta. */
export interface ComentarioDeEjecucion {
  /** Un trozo del texto de esa línea, que no puede aparecer en ninguna otra. Así sobrevive a los cambios. */
  readonly en: string;
  /** Si el ejemplo tiene varios archivos, en cuál está la línea. */
  readonly archivo?: string;
  readonly texto: string;
}

/** Cómo seguir con un depurador el programa de un ejemplo. */
export interface ConfiguracionDeEjecucion {
  readonly lenguaje: LenguajeObservable;
  /** Orden que prepara el programa con información de depuración: «gcc -g -O0 lista.c -o lista». */
  readonly preparar?: string;
  /** Lo que se observa: «./lista» en C, C++ y Rust; «nombres.py» en Python; la clase principal en Java. */
  readonly programa: string;
  /** Solo se para en estas funciones. Por omisión, en todas las de los archivos del ejemplo. */
  readonly funciones?: readonly string[];
  /** Solo se para en las líneas de esta región del código. */
  readonly region?: string;
  /** Cuántos instantes se guardan como mucho. Por omisión, 500. */
  readonly instantes?: number;
  readonly comentarios?: readonly ComentarioDeEjecucion[];
}

/** Un ejemplo cuyo programa mide. Las palabras se leen del manifiesto; los números, de `medidas.json`. */
export interface ConfiguracionDeMedicion {
  /** El paso cuyo programa mide. Los anteriores lo preparan. */
  readonly paso: string;
  readonly pregunta: string;
  readonly magnitud: string;
  readonly unidad: string;
  readonly variable: string;
  /** Qué podría estar falseando el resultado y qué no permite concluir. */
  readonly amenazas: readonly [string, ...string[]];
}

export interface ManifiestoDeEjemplo {
  readonly id: IdEjemplo;
  readonly titulo: string;
  readonly archivos: readonly [string, ...string[]];
  readonly pasos: readonly [PasoDeEjemplo, ...PasoDeEjemplo[]];
  /** Falso si la salida cambia en cada ejecución: direcciones, tiempos, orden entre hilos. */
  readonly determinista: boolean;
  readonly ejecucion?: ConfiguracionDeEjecucion;
  readonly medicion?: ConfiguracionDeMedicion;
}

export interface HuellaDeArchivo {
  readonly nombre: string;
  /** SHA-256 de sus bytes, en hexadecimal. */
  readonly huella: string;
}

/** De qué está hecha una huella. Se guarda para poder decir qué archivo ha cambiado, no solo que algo cambió. */
export interface HuellasDeFuentes {
  /** SHA-256 de la parte del manifiesto que decide lo que ocurre; los textos del autor no cuentan. */
  readonly manifiesto: string;
  /** En el orden en que los declara el manifiesto. */
  readonly archivos: readonly HuellaDeArchivo[];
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
  readonly huellas?: HuellasDeFuentes;
  readonly ejecutado: string;
  readonly herramientas: Readonly<Record<string, string>>;
  /** Solo si el resultado puede cambiar de una vez a otra: es lo que hace falta para saber si una medida vale. */
  readonly estado?: EstadoDeLaMaquina;
  readonly pasos: readonly ResultadoDePaso[];
}

/** Cómo estaba la máquina al ejecutar un ejemplo. Lo que Linux no cuenta en una máquina es `null`. */
export interface EstadoDeLaMaquina {
  /** El perfil de energía, con el nombre que le da Linux: «performance», «balanced», «low-power». */
  readonly perfil: string | null;
  /** La frecuencia más alta que alcanzó algún núcleo mientras se ejecutaba. */
  readonly megahercios: number | null;
  /** La que tiene permitida como mucho. */
  readonly megaherciosPermitidos: number | null;
  readonly turbo: boolean | null;
  /** Cuántos programas querían un núcleo, de media, en el minuto anterior. */
  readonly carga: number | null;
}

/** Los perfiles en los que el procesador va más lento de lo que puede. */
const PERFILES_DE_AHORRO: ReadonlySet<string> = new Set(['low-power', 'quiet', 'cool']);

export const enAhorro = ({ perfil }: EstadoDeLaMaquina): boolean =>
  perfil !== null && PERFILES_DE_AHORRO.has(perfil);

/** Lo que, pegado delante o detrás, convierte una palabra o un número en otro. */
const SIGUE_ANTES = { palabra: /[\p{L}\p{N}_]$/u, numero: /(?:[\p{L}\p{N}_-]|\p{N}[.,])$/u };
const SIGUE_DESPUES = { palabra: /^[\p{L}\p{N}_]/u, numero: /^(?:[\p{L}\p{N}_]|[.,]\p{N})/u };

function apareceEntero(texto: string, salida: string): boolean {
  const clase = (extremo: RegExpExecArray | null) =>
    extremo === null ? null : /\p{N}/u.test(extremo[0]) ? 'numero' : 'palabra';
  const inicio = clase(/^[\p{L}\p{N}_]/u.exec(texto));
  const fin = clase(/[\p{L}\p{N}_]$/u.exec(texto));
  for (let lugar = salida.indexOf(texto); lugar !== -1; lugar = salida.indexOf(texto, lugar + 1)) {
    const cortado =
      (inicio !== null && SIGUE_ANTES[inicio].test(salida.slice(0, lugar))) ||
      (fin !== null && SIGUE_DESPUES[fin].test(salida.slice(lugar + texto.length)));
    if (!cortado) return true;
  }
  return false;
}

function coincide(esperada: SalidaEsperada | undefined, salida: string): boolean {
  if (esperada === undefined) return true;
  return 'contiene' in esperada
    ? apareceEntero(esperada.contiene, salida)
    : new RegExp(esperada.patron, 'mu').test(salida);
}

/**
 * Lo que cada detector escribe solo cuando ha encontrado algo. Todos hablan por la salida de errores.
 * Que un programa escriba «heap-use-after-free» por su cuenta no significa que alguien lo haya
 * detectado. Valgrind escribe siempre un resumen, también cuando no hay nada («definitely lost:
 * 0 bytes»), así que de él se mira la cuenta de errores.
 */
const INFORME_DE: Readonly<Record<Detector, RegExp>> = {
  address: /ERROR: AddressSanitizer: /u,
  undefined: /: runtime error: /u,
  thread: /WARNING: ThreadSanitizer: /u,
  memory: /WARNING: MemorySanitizer: /u,
  leak: /ERROR: LeakSanitizer: /u,
  /** Al guardarse, el número de proceso pasa a ser ‹pid›: cambia de una ejecución a otra. */
  valgrind: /^==(?:\d+|‹pid›)== ERROR SUMMARY: [1-9]/mu,
  miri: /^error: Undefined Behavior: /mu,
};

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
      return INFORME_DE[expectativa.herramienta].test(errores) && errores.includes(expectativa.aviso);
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
  /**
   * Su dirección menos la del origen de su región: el primer byte del bloque o de la sección y, en la
   * pila, el byte que sigue al marco más antiguo, así que ahí es negativo. Las direcciones absolutas
   * cambian en cada ejecución. `null` si el lenguaje no deja saberla, como en Python, o si no está en su
   * marco, como lo que ve un cierre de Rust de quien lo escribió.
   */
  readonly desplazamiento: number | null;
  /** Lo que ocupa; `null` si el lenguaje no deja saberlo. Un 0 es que no ocupa nada. */
  readonly bytes: number | null;
  readonly valor: string;
  /** Contenido en hexadecimal, en el orden en que está en memoria; `null` si el lenguaje no lo expone. */
  readonly representacion: string | null;
  readonly partes: readonly DatoEnMemoria[];
  /** Pieza a la que apunta o se refiere, si lo hace. */
  readonly apuntaA: IdPieza | null;
  readonly estado: 'sin-inicializar' | 'vivo' | 'movido' | 'terminado';
}

/** Un trozo seguido de memoria, de `desde`, incluido, a `hasta`, sin incluir. Mismo origen que los datos. */
export interface TramoDeMemoria {
  readonly desde: number;
  readonly hasta: number;
}

/** Un registro que la llamada guarda en la pila para reponerlo al volver. */
export interface RegistroGuardado {
  /** «rip» es la dirección de vuelta: por dónde sigue quien llamó. */
  readonly registro: string;
  readonly desplazamiento: number;
  readonly bytes: number;
}

export interface MarcoDeLlamada {
  /** Dura lo que dura la llamada: dos llamadas a la misma función nunca lo comparten. */
  readonly id: IdPieza;
  readonly funcion: string;
  /** Si el ejemplo tiene varios archivos, el de `linea`. Por omisión, el del hilo. */
  readonly archivo?: string;
  readonly linea: number;
  /** Lo que ocupa el marco en la pila del hilo. Falta si el lenguaje no lo expone. */
  readonly tramo?: TramoDeMemoria;
  readonly guardados?: readonly RegistroGuardado[];
  readonly datos: readonly DatoEnMemoria[];
}

export interface HiloDeEjecucion {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly archivo: string;
  /** Línea que está a punto de ejecutar; `null` si está dentro de código ajeno o esperando. */
  readonly linea: number | null;
  /** De la llamada más antigua a la que se está ejecutando, que va la última. */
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
  /**
   * Distancia de su primer byte al principio del montón. Dos bloques con la misma ocuparon el mismo sitio,
   * uno después de otro. Falta si el asignador lo ha puesto en otra zona o el lenguaje no lo expone.
   */
  readonly desplazamiento?: number;
  /** `null` si el lenguaje no deja saberlo. */
  readonly bytes: number | null;
  readonly estado: 'reservado' | 'liberado';
  readonly contenido: readonly DatoEnMemoria[];
}

/** Lo que deja una función al volver, en su registro, para que lo use quien la llamó. */
export interface ValorDevuelto {
  /** El marco que acaba de desaparecer. */
  readonly marco: IdPieza;
  readonly valor: string;
  readonly apuntaA: IdPieza | null;
}

export interface InstanteDeEjecucion {
  /** El que acaba de avanzar va primero. */
  readonly hilos: readonly [HiloDeEjecucion, ...HiloDeEjecucion[]];
  readonly regiones: readonly RegionDeMemoria[];
  readonly dinamica: readonly BloqueDinamico[];
  /** Solo en el instante que sigue a la vuelta de una función que devuelve algo. */
  readonly devuelto?: ValorDevuelto;
  /** Todo lo que el programa ha escrito hasta ahora. */
  readonly salida: string;
  /** Explicación del autor para este instante, si la hay. */
  readonly comentario: string | null;
}

/** Cómo terminó lo que se siguió con el depurador. */
export type Desenlace =
  | { readonly clase: 'termina'; readonly codigo: number }
  | { readonly clase: 'muere-por'; readonly senal: string }
  /** El programa seguía: se llegó al máximo de instantes. */
  | { readonly clase: 'se-corta' }
  /** Todos los hilos esperan a otro y ninguno puede seguir: el último instante es el del interbloqueo. */
  | { readonly clase: 'se-bloquea' };

export interface Ejecucion {
  readonly id: IdEjemplo;
  readonly huella: string;
  readonly huellas?: HuellasDeFuentes;
  readonly generado: string;
  readonly herramientas: Readonly<Record<string, string>>;
  readonly instantes: readonly [InstanteDeEjecucion, ...InstanteDeEjecucion[]];
  readonly desenlace?: Desenlace;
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

/**
 * Trozo del código fuente, con líneas y columnas desde 1. El final no se incluye. Las columnas son
 * posiciones de JavaScript, como las de `slice`: una letra con tilde cuenta una y un emoji, dos.
 */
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
  readonly huellas?: HuellasDeFuentes;
  readonly generado: string;
  readonly herramientas: Readonly<Record<string, string>>;
  readonly capas: readonly CapaDeRayosX[];
}

// — Rayos X: lo que pide el autor ————————————————————————————————————————————

/** Lo que sabe generar `pnpm rayosx`. Cada línea guarda el tramo de código del que procede. */
export const CAPAS_GENERABLES = [
  'arbol-clang',
  'llvm-ir',
  'mir',
  'bytecode-jvm',
  'bytecode-cpython',
  'ptx',
  'ensamblador',
  'sass',
  'codigo-maquina',
  'disposicion',
] as const;
export type CapaGenerable = (typeof CAPAS_GENERABLES)[number];

/** A qué profundidad mira cada capa que se genera. */
export const PROFUNDIDAD_DE_CAPA: Readonly<Record<CapaGenerable, Profundidad>> = {
  /** El árbol de Clang, con los tipos ya resueltos. */
  'arbol-clang': 'arbol',
  /** LLVM IR, de Clang o de rustc. */
  'llvm-ir': 'intermedia',
  mir: 'intermedia',
  'bytecode-jvm': 'intermedia',
  'bytecode-cpython': 'intermedia',
  ptx: 'intermedia',
  /** De GCC, de Clang o de rustc. */
  ensamblador: 'ensamblador',
  sass: 'ensamblador',
  /** El objeto ya ensamblado, desensamblado: cada instrucción con sus bytes. */
  'codigo-maquina': 'bytes',
  /** Dónde cae cada campo de cada tipo: desplazamiento, tamaño y relleno. */
  disposicion: 'bytes',
};

export const ARQUITECTURAS = ['x86-64', 'aarch64', 'riscv64'] as const;
export type Arquitectura = (typeof ARQUITECTURAS)[number];
/** Una generación de GPU de NVIDIA, como la llama nvcc: «sm_89» es Ada. Cada una tiene sus propias instrucciones. */
export type ArquitecturaDeGpu = `sm_${string}`;

/** Una capa que escribe una herramienta. La orden exacta la compone `pnpm rayosx` y se guarda con ella. */
export interface CapaGeneradaPedida {
  /** Nombre estable dentro de estos rayos X: «ensamblador-o2». Las notas lo usan para señalarla. */
  readonly id: string;
  readonly genera: CapaGenerable;
  /**
   * En C y C++, quién compila. Por omisión, GCC. El árbol, el LLVM IR, la disposición y todo lo que no es para
   * x86-64 solo lo da Clang.
   */
  readonly compilador?: 'gcc' | 'clang';
  /**
   * Por omisión, x86-64. Solo cuenta en el LLVM IR, el ensamblador, el código máquina y la disposición. En CUDA hay que
   * decir siempre la de la GPU, porque la que pone nvcc por su cuenta cambia de una versión a otra.
   */
  readonly arquitectura?: Arquitectura | ArquitecturaDeGpu;
  /** Lo que se añade a la orden: «-O2», «-std=c++23 -O2 -march=x86-64-v3». La depuración la pide la herramienta. */
  readonly opciones?: string;
  /** En el LLVM IR, qué etiquetas se enseñan, como `tbaa`, con las fichas a las que llevan. Por omisión, ninguna. */
  readonly fichas?: readonly string[];
}

/** Las profundidades que no escribe ninguna herramienta: las explica alguien que ha leído el documento. */
export const PROFUNDIDADES_EXPLICADAS = ['gramatica', 'semantica', 'maquina'] as const;
export type ProfundidadExplicada = (typeof PROFUNDIDADES_EXPLICADAS)[number];

export interface LineaExplicada {
  readonly texto: string;
  /** Trozo del código del que habla, copiado tal cual. Tiene que aparecer una sola vez en el archivo. */
  readonly en?: string;
  readonly sigueEn?: readonly Elemento[];
}

export interface CapaExplicadaPedida {
  readonly id: string;
  readonly explica: ProfundidadExplicada;
  /** Qué documento y qué parte: «C23 · 6.2.1». */
  readonly variante: string;
  readonly categoria: CategoriaEpistemica;
  readonly cita: Cita;
  readonly lineas: readonly [LineaExplicada, ...LineaExplicada[]];
}

/**
 * Explicación del autor para una línea de una capa generada. La capa cambia con cada versión del
 * compilador, así que la nota no guarda un número de línea, sino cómo encontrarla: entre las líneas
 * que proceden de `de`, la única que contiene `contiene`. Si no encuentra ninguna, o encuentra dos,
 * es un defecto.
 */
export interface NotaDeRayosX {
  /** El `id` de una capa generada, o «fuente». */
  readonly capa: string;
  readonly contiene: string;
  /** Trozo del código, copiado tal cual y presente una sola vez. Sin él, cuenta toda la capa. */
  readonly de?: string;
  readonly texto: string;
  readonly sigueEn?: readonly Elemento[];
}

/** `rayosx/<id>/manifiesto.json`. Lo generado va a `capas.json`; los textos se leen de aquí. */
export interface ManifiestoDeRayosX {
  /** Igual que el nombre de la carpeta: «rx-suma» vive en `rayosx/rx-suma/`. */
  readonly id: IdRayosX;
  readonly titulo: string;
  /** La construcción, en un solo archivo de la misma carpeta. Su extensión dice el lenguaje. */
  readonly archivo: string;
  /** Si solo interesa un trozo del archivo: se muestra ese trozo y, de cada capa, lo que procede de él. */
  readonly region?: string;
  readonly capas: readonly [CapaGeneradaPedida, ...CapaGeneradaPedida[]];
  readonly explicadas?: readonly CapaExplicadaPedida[];
  readonly notas?: readonly NotaDeRayosX[];
}

// — Mediciones ———————————————————————————————————————————————————————————————

export interface EntornoDeMedicion {
  readonly procesador: string;
  readonly sistema: string;
  readonly compilador: string;
  readonly opciones: string;
  readonly aislamiento: string;
  /** La frecuencia más alta que alcanzó algún núcleo mientras se medía. Falta si nadie la anotó. */
  readonly megahercios?: number;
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
  readonly huellas?: HuellasDeFuentes;
  readonly pregunta: string;
  readonly magnitud: string;
  readonly unidad: string;
  readonly variable: string;
  readonly entorno: EntornoDeMedicion;
  readonly series: readonly [SerieMedida, ...SerieMedida[]];
  /** Qué podría estar falseando el resultado y qué no permite concluir. */
  readonly amenazas: readonly [string, ...string[]];
}
