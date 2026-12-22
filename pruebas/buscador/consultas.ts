/**
 * Lo que escribiría un lector, en español y en inglés, y lo que espera ver el primero.
 *
 * Cada consulta lleva el resultado que dictan las reglas del buscador: si un término y un capítulo se
 * llaman igual, va primero el término; si la consulta es el nombre entero de algo, eso va antes que lo que
 * solo lo menciona. Hay nombres escritos con y sin tildes, en plural, con erratas, abreviados y en inglés.
 */
import type { Elemento } from '../../src/domain/conexiones/conexiones.ts';

export type Consulta = readonly [texto: string, esperado: Elemento];

/** Términos por su nombre en español, con y sin tildes y en plural. */
const EN_ESPANOL: readonly Consulta[] = [
  ['línea de caché', 'termino:linea-de-cache'],
  ['linea de cache', 'termino:linea-de-cache'],
  ['líneas de caché', 'termino:linea-de-cache'],
  ['compartición falsa', 'termino:comparticion-falsa'],
  ['comparticion falsa', 'termino:comparticion-falsa'],
  ['tabla virtual', 'termino:vtable'],
  ['memoria virtual', 'termino:memoria-virtual'],
  ['invalidación de la TLB', 'termino:invalidacion-de-tlb'],
  ['fallo de página', 'termino:fallo-de-pagina'],
  ['fallos de pagina', 'termino:fallo-de-pagina'],
  ['tabla de páginas', 'termino:tabla-de-paginas'],
  ['páginas enormes', 'termino:pagina-enorme'],
  ['conjunto de trabajo', 'termino:conjunto-de-trabajo'],
  ['cambio de contexto', 'termino:cambio-de-contexto'],
  ['llamada al sistema', 'termino:llamada-al-sistema'],
  ['interbloqueo', 'termino:interbloqueo'],
  ['semáforo', 'termino:semaforo'],
  ['condición de carrera', 'termino:condicion-de-carrera'],
  ['carrera de datos', 'termino:carrera-de-datos'],
  ['predicción de saltos', 'termino:prediccion-de-saltos'],
  ['ejecución fuera de orden', 'termino:ejecucion-fuera-de-orden'],
  ['búfer de reordenación', 'termino:bufer-de-reordenacion'],
  ['coherencia de caché', 'termino:coherencia-de-cache'],
  ['protocolo MESI', 'termino:protocolo-mesi'],
  ['comprobador de préstamos', 'termino:comprobador-de-prestamos'],
  ['recolección de basura', 'termino:recoleccion-de-basura'],
  ['conteo de referencias', 'termino:conteo-de-referencias'],
  ['uso tras liberar', 'termino:uso-tras-liberar'],
  ['doble liberación', 'termino:doble-liberacion'],
  ['desbordamiento de búfer', 'termino:desbordamiento-de-bufer'],
  ['comportamiento indefinido', 'termino:comportamiento-indefinido'],
  ['puntero colgante', 'termino:puntero-colgante'],
  ['convención de llamada', 'termino:convencion-de-llamada'],
  ['asignación de registros', 'termino:asignacion-de-registros'],
  ['divergencia de warp', 'termino:divergencia-de-warp'],
  ['teorema CAP', 'termino:teorema-cap'],
  ['confirmación en dos fases', 'termino:confirmacion-en-dos-fases'],
  ['bucle de juego', 'termino:bucle-de-juego'],
  ['máquina de Turing', 'termino:maquina-de-turing'],
  ['problema de la parada', 'termino:problema-de-la-parada'],
  ['complemento a dos', 'termino:complemento-a-dos'],
  ['duración de almacenamiento', 'termino:duracion-de-almacenamiento'],
  ['reloj de Lamport', 'termino:reloj-de-lamport'],
];

/** Términos por su nombre en inglés, por una sigla o por otra forma de llamarlos. */
const EN_INGLES: readonly Consulta[] = [
  ['cache line', 'termino:linea-de-cache'],
  ['cache lines', 'termino:linea-de-cache'],
  ['false sharing', 'termino:comparticion-falsa'],
  ['sharing falso', 'termino:comparticion-falsa'],
  ['vtable', 'termino:vtable'],
  ['virtual memory', 'termino:memoria-virtual'],
  ['TLB shootdown', 'termino:invalidacion-de-tlb'],
  ['page fault', 'termino:fallo-de-pagina'],
  ['page table', 'termino:tabla-de-paginas'],
  ['huge pages', 'termino:pagina-enorme'],
  ['working set', 'termino:conjunto-de-trabajo'],
  ['context switch', 'termino:cambio-de-contexto'],
  ['system call', 'termino:llamada-al-sistema'],
  ['syscall', 'termino:llamada-al-sistema'],
  ['deadlock', 'termino:interbloqueo'],
  ['race condition', 'termino:condicion-de-carrera'],
  ['data race', 'termino:carrera-de-datos'],
  ['branch prediction', 'termino:prediccion-de-saltos'],
  ['out of order execution', 'termino:ejecucion-fuera-de-orden'],
  ['reorder buffer', 'termino:bufer-de-reordenacion'],
  ['ROB', 'termino:bufer-de-reordenacion'],
  ['cache coherence', 'termino:coherencia-de-cache'],
  ['MESI', 'termino:protocolo-mesi'],
  ['SIMD', 'termino:simd'],
  ['NUMA', 'termino:numa'],
  ['RAII', 'termino:raii'],
  ['borrow checker', 'termino:comprobador-de-prestamos'],
  ['ownership', 'termino:propiedad'],
  ['garbage collection', 'termino:recoleccion-de-basura'],
  ['reference counting', 'termino:conteo-de-referencias'],
  ['use after free', 'termino:uso-tras-liberar'],
  ['double free', 'termino:doble-liberacion'],
  ['buffer overflow', 'termino:desbordamiento-de-bufer'],
  ['undefined behavior', 'termino:comportamiento-indefinido'],
  ['undefined behaviour', 'termino:comportamiento-indefinido'],
  ['dangling pointer', 'termino:puntero-colgante'],
  ['calling convention', 'termino:convencion-de-llamada'],
  ['register allocation', 'termino:asignacion-de-registros'],
  ['SSA', 'termino:forma-ssa'],
  ['JIT', 'termino:compilacion-jit'],
  ['warp divergence', 'termino:divergencia-de-warp'],
  ['CAP theorem', 'termino:teorema-cap'],
  ['two-phase commit', 'termino:confirmacion-en-dos-fases'],
  ['2PC', 'termino:confirmacion-en-dos-fases'],
  ['game loop', 'termino:bucle-de-juego'],
  ['Turing machine', 'termino:maquina-de-turing'],
  ['halting problem', 'termino:problema-de-la-parada'],
  ["two's complement", 'termino:complemento-a-dos'],
  ['storage duration', 'termino:duracion-de-almacenamiento'],
  ['Lamport clock', 'termino:reloj-de-lamport'],
];

/** Con una errata de las que se cometen al teclear deprisa. */
const CON_ERRATAS: readonly Consulta[] = [
  ['compartcion falsa', 'termino:comparticion-falsa'],
  ['interbloquo', 'termino:interbloqueo'],
  ['predicion de saltos', 'termino:prediccion-de-saltos'],
  ['garbage colection', 'termino:recoleccion-de-basura'],
  ['dedlock', 'termino:interbloqueo'],
  ['refernce counting', 'termino:conteo-de-referencias'],
];

/** Capítulos y apartados por su título, que no siempre dice el nombre del término. */
const EN_EL_LIBRO: readonly Consulta[] = [
  ['el muro de memoria', 'capitulo:cache'],
  ['una caché para las traducciones', 'capitulo:tlb'],
  ['hilos y cambios de contexto', 'capitulo:hilos'],
  ['en rust cada valor tiene un dueño', 'capitulo:propiedad-en-rust'],
  ['saber qué memoria sigue viva', 'capitulo:recolectar-basura'],
  ['cachés de verdad', 'capitulo:jerarquia-de-caches'],
  ['liberar al salir del ámbito', 'capitulo:raii'],
  ['cuánto dura el sitio', 'seccion:ambito-y-vida#cuánto-dura-el-sitio'],
  ['el falso amigo de rust', 'seccion:ambito-y-vida#el-falso-amigo-de-rust'],
  ['dos archivos, un objeto', 'seccion:ambito-y-vida#dos-archivos-un-objeto'],
];

/** La historia y la biblioteca: hitos, obras por título o por autor, rutas, temas y colecciones. */
const EN_LA_BIBLIOTECA: readonly Consulta[] = [
  ['algoritmo de tomasulo', 'hito:ms-1967-tomasulo-ooo'],
  ['meltdown y spectre', 'hito:ms-2018-meltdown-spectre'],
  ['el caso a favor de risc', 'hito:ms-1980-patterson-risc'],
  ['teoría unificada del garbage collection', 'hito:ms-2004-bacon-unified-theory-gc'],
  ['relojes lógicos happens-before', 'hito:ms-1979-lamport-happens-before-sc'],
  ['sistema de tiempo compartido unix', 'hito:ms-1974-ritchie-thompson-unix'],
  ['what every programmer should know about memory', 'recurso:drepper-2007-memory'],
  ['drepper memory', 'recurso:drepper-2007-memory'],
  ['paxos made simple', 'recurso:16_pap_2001_lamport_paxos_made_simple'],
  ['mapreduce simplified data processing', 'recurso:16_pap_2004_dean_ghemawat_mapreduce_osdi'],
  ['spectre attacks', 'recurso:kocher-2019-spectre'],
  ['the working set model for program behavior', 'recurso:03-paper-1968-denning-ws-1968'],
  ['denning 1970', 'recurso:03-ref-1970-denning-virtual-memory'],
  ['futexes are tricky', 'recurso:03-paper-2011-drepper-futex-2011'],
  ['structured programming with go to statements', 'recurso:05-1974-knuth-structured-programming-with-goto'],
  ['what every computer scientist should know about floating-point', 'recurso:goldberg-1991-floating-point'],
  ['ruta ascendente completa', 'ruta:track-01-bottom-up-full-stack'],
  ['columna vertebral causal', 'hiperarista:he-causal-evolutionary-spine-1936-2026'],
  ['microarquitectura cpu caches dram', 'carpeta:02_cpu_caches_y_transferencia'],
];

export const CONSULTAS: readonly Consulta[] = [
  ...EN_ESPANOL,
  ...EN_INGLES,
  ...CON_ERRATAS,
  ...EN_EL_LIBRO,
  ...EN_LA_BIBLIOTECA,
];
