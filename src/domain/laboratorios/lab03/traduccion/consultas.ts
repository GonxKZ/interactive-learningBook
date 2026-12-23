/** Preguntas sobre el estado que comparten las acciones, las piezas y los invariantes. */
import { ambos, ARQUITECTURAS, indiceEn, mirarLinea, reglasEn, SIN_LIMITES } from './arquitecturas.ts';
import type { Arquitectura, Lectura, Reglas } from './arquitecturas.ts';
import type { EstadoDeTraduccion, LineaLeida, Nucleo, Orden, Proceso, Tablas } from './tipos.ts';

export const arquitecturaDe = ({ configuracion }: EstadoDeTraduccion): Arquitectura =>
  ARQUITECTURAS[configuracion.arquitectura];

export const reglasDe = ({ configuracion }: EstadoDeTraduccion): Reglas =>
  reglasEn(configuracion.arquitectura, configuracion.reglas);

export const procesoLlamado = ({ configuracion }: EstadoDeTraduccion, nombre: string): Proceso | undefined =>
  configuracion.procesos.find((proceso) => proceso.nombre === nombre);

/** El número con el que se marcan las entradas de un proceso; sin identificadores, todas llevan el mismo. */
export const identificadorDe = (estado: EstadoDeTraduccion, nombre: string): number =>
  estado.configuracion.conIdentificador ? (procesoLlamado(estado, nombre)?.identificador ?? 0) : 0;

export const lineaEn = (tablas: Tablas, marco: number, linea: number): bigint => tablas[marco]?.[linea] ?? 0n;

/** El marco de la tabla en la que empieza el recorrido de esta dirección. */
export function primeraTabla(estado: EstadoDeTraduccion, nombre: string, direccion: bigint): number {
  const proceso = procesoLlamado(estado, nombre);
  const usaLaAlta = proceso?.raizAlta !== undefined && direccion >> 63n === 1n;
  return (usaLaAlta ? proceso.raizAlta : proceso?.raiz) ?? 0;
}

export interface Recorrido {
  readonly leidas: readonly LineaLeida[];
  /** Lo que decía la última línea leída, con los permisos de todas. */
  readonly final: Lectura;
}

/** Recorre las tablas tal como están ahora mismo, sin atajos y sin tocar nada. */
export function recorrer(estado: EstadoDeTraduccion, proceso: string, direccion: bigint): Recorrido {
  const arquitectura = arquitecturaDe(estado);
  let marco = primeraTabla(estado, proceso, direccion);
  let permisos = SIN_LIMITES;
  const leidas: LineaLeida[] = [];
  let final: Lectura = { clase: 'ausente' };
  for (const [nivel, { bit }] of arquitectura.niveles.entries()) {
    const linea = indiceEn(direccion, bit);
    leidas.push({ marco, linea, nivel });
    final = mirarLinea(arquitectura, lineaEn(estado.tablas, marco, linea), nivel, reglasDe(estado));
    if (final.clase === 'ausente' || final.clase === 'reservada') break;
    permisos = ambos(permisos, final.permisos);
    final = { ...final, permisos };
    if (final.clase === 'pagina') break;
    marco = final.marco;
  }
  return { leidas, final };
}

/** El camino por las tablas de la dirección que se está mirando, tal como están ahora mismo. */
export const elCamino = (estado: EstadoDeTraduccion): Recorrido =>
  recorrer(estado, procesoMirado(estado), estado.direccion);

/** El proceso al que pertenece la dirección que se está mirando. */
export const procesoMirado = ({ nucleos, mirada }: EstadoDeTraduccion): string =>
  mirada.proceso ?? nucleos[mirada.nucleo]?.proceso ?? '';

export const escritasEn = ({ tablas }: EstadoDeTraduccion, marco: number): readonly number[] =>
  Object.entries(tablas[marco] ?? {}).flatMap(([linea, valor]) => (valor === 0n ? [] : [Number(linea)]));

export interface TablaAbierta {
  /** La línea que elige la dirección que se está mirando. */
  readonly laSuya: number;
  /** Las demás que se ven. */
  readonly vecinas: readonly number[];
}

/**
 * Una tabla se abre si pasa por ella la dirección que se está mirando. Entonces enseña la línea que toca y, si las
 * tablas se ven por dentro, las demás que tienen algo escrito o lo tenían al empezar. Las otras están cerradas.
 *
 * Si una línea lleva de vuelta a su misma tabla, el recorrido lee dos líneas de ella y se enseñan las dos.
 */
export function abiertaPor(estado: EstadoDeTraduccion, marco: number): TablaAbierta | null {
  const [laSuya, ...otraVez] = elCamino(estado).leidas.flatMap((leida) =>
    leida.marco === marco ? [leida.linea] : [],
  );
  if (laSuya === undefined) return null;
  const { tablasPorDentro, tablas } = estado.configuracion;
  const todas = tablasPorDentro
    ? [...otraVez, ...escritasEn(estado, marco), ...Object.keys(tablas[marco] ?? {}).map(Number)]
    : otraVez;
  return {
    laSuya,
    vecinas: [...new Set(todas)].filter((linea) => linea !== laSuya).toSorted((a, b) => a - b),
  };
}

/**
 * Si una línea está a la vista. El procesador puede leer una que no: si recuerda dónde está una tabla, sigue por ella
 * aunque la línea que llevaba hasta allí se haya borrado.
 */
export function seVeLaLinea(
  estado: EstadoDeTraduccion,
  { marco, linea }: Pick<LineaLeida, 'marco' | 'linea'>,
): boolean {
  const abierta = abiertaPor(estado, marco);
  return abierta !== null && (abierta.laSuya === linea || abierta.vecinas.includes(linea));
}

/** El núcleo ha avisado a otros y alguno no ha contestado todavía. */
export const estaEsperando = ({ nucleos }: EstadoDeTraduccion, indice: number): boolean =>
  nucleos[indice]?.tarea?.fase === 'esperar' &&
  nucleos.some(({ avisos }) => avisos.some(({ de }) => de === indice));

/**
 * Un aviso interrumpe entre dos instrucciones, nunca a mitad de un acceso. Quien espera a los demás sigue
 * contestando: si no, dos núcleos que se avisaran a la vez se quedarían esperándose para siempre.
 */
export const puedeAtender = ({ avisos, tarea }: Nucleo): boolean =>
  avisos.length > 0 && (tarea === null || tarea.fase === 'esperar');

/** La próxima orden del guion que le toca a un núcleo. */
export const ordenPendiente = (
  { configuracion, nucleos }: EstadoDeTraduccion,
  nucleo: number,
): Orden | undefined =>
  configuracion.guion.filter((orden) => orden.nucleo === nucleo)[nucleos[nucleo]?.empezadas ?? 0];

/**
 * Las tablas de los procesos, cada una con su nivel. Se buscan en las tablas del principio: si el lector
 * apaga una línea intermedia, las que colgaban de ella siguen en su sitio aunque ya no se llegue a ellas.
 */
export function nivelesDeLasTablas({ configuracion }: EstadoDeTraduccion): ReadonlyMap<number, number> {
  const { procesos, tablas } = configuracion;
  const reglas = reglasEn(configuracion.arquitectura, configuracion.reglas);
  const arquitectura = ARQUITECTURAS[configuracion.arquitectura];
  const niveles = new Map<number, number>();
  const visitar = (marco: number, nivel: number): void => {
    const tabla = tablas[marco];
    if (niveles.has(marco) || tabla === undefined) return;
    niveles.set(marco, nivel);
    for (const linea of Object.values(tabla)) {
      const lectura = mirarLinea(arquitectura, linea, nivel, reglas);
      if (lectura.clase === 'tabla') visitar(lectura.marco, nivel + 1);
    }
  };
  for (const { raiz, raizAlta } of procesos) {
    visitar(raiz, 0);
    if (raizAlta !== undefined) visitar(raizAlta, 0);
  }
  return niveles;
}
