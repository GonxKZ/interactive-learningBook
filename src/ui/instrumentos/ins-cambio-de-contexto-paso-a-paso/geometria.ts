/** Las cuentas del dibujo de `ins-cambio-de-contexto-paso-a-paso`: de quién es cada cosa y qué mudanza se hace. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Estado } from '#dominio/instrumentos/ins-cambio-de-contexto-paso-a-paso/instrumento.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export type Proceso = Estado['procesos'][number];
export type Registro = keyof Estado['registros'];
export const REGISTROS = ['pc', 'sp', 'ra', 's0', 'a0'] as const satisfies readonly Registro[];

/** De quién son unos registros: de un proceso, del núcleo mientras trabaja para él o del planificador. */
export type Dueno = 'proceso' | 'nucleo' | 'planificador';

const DUENOS: Readonly<Record<Estado['fase'], Dueno>> = {
  usuario: 'proceso',
  'recien-entrado': 'proceso',
  guardado: 'proceso',
  'en-el-nucleo': 'nucleo',
  cede: 'nucleo',
  'carga-planificador': 'nucleo',
  planificador: 'planificador',
  elegido: 'planificador',
  'carga-proceso': 'planificador',
  vuelve: 'nucleo',
};

/** De quién es lo que hay en un registro. Al saltar el reloj el `pc` ya es del núcleo, y los demás todavía no. */
export const duenoDe = ({ fase }: Estado, registro: Registro): Dueno =>
  registro === 'pc' && (fase === 'recien-entrado' || fase === 'guardado') ? 'nucleo' : DUENOS[fase];

/** Sobre qué pila se está trabajando. */
export const pilaEnUso = ({ fase, actual }: Estado): { readonly de: Dueno; readonly pid: number } => ({
  de: DUENOS[fase],
  pid: actual,
});

export const nombreDelActual = ({ procesos, actual }: Estado): string =>
  procesos.find(({ pid }) => pid === actual)?.nombre ?? '';

/** «Los registros son de shell», «del núcleo, por shell», «del planificador». */
export function deQuienSon(estado: Estado): string {
  const nombre = nombreDelActual(estado);
  switch (DUENOS[estado.fase]) {
    case 'proceso':
      return duenoDe(estado, 'pc') === 'nucleo' ? `de ${nombre}, menos el pc` : `de ${nombre}`;
    case 'nucleo':
      return `del núcleo, por ${nombre}`;
    case 'planificador':
      return 'del planificador';
  }
}

/** Dentro de la ficha de un proceso no hace falta repetir de quién es cada cosa: «yield de shell» es «yield». */
export const sinDueno = (valor: string, nombre: string): string =>
  valor.endsWith(` ${nombre}`) ? valor.slice(0, -nombre.length - 1).replace(/ (?:de|para|por)$/u, '') : valor;

/** Si al volver encontrará lo de la vez anterior, porque esta vez nadie ha guardado sus registros. */
export function estaViejo({ fase, actual }: Estado, { pid, trapframe, tenia }: Proceso): boolean {
  const todaviaNo = pid === actual && (fase === 'usuario' || fase === 'recien-entrado');
  return !todaviaNo && (trapframe.pc !== tenia.pc || trapframe.a0 !== tenia.a0);
}

export interface Mudanza {
  readonly hacia: 'memoria' | 'procesador';
  /** La hoja de la memoria de la que salen o a la que van los registros. */
  readonly hoja: IdPieza;
}

/** Los registros que se han guardado o repuesto en este paso, si ha habido mudanza. */
export function mudanzaDe(anterior: Estado | null, estado: Estado): Mudanza | null {
  if (anterior === null || anterior.fase === estado.fase) return null;
  const suya = `proceso-${estado.actual}`;
  switch (anterior.fase) {
    case 'recien-entrado':
      return estado.guardaAlEntrar ? { hacia: 'memoria', hoja: `${suya}/trapframe` } : null;
    case 'cede':
      return { hacia: 'memoria', hoja: `${suya}/context` };
    case 'carga-planificador':
      return { hacia: 'procesador', hoja: 'planificador/context' };
    case 'elegido':
      return { hacia: 'memoria', hoja: 'planificador/context' };
    case 'carga-proceso':
      return { hacia: 'procesador', hoja: `${suya}/context` };
    case 'vuelve':
      return { hacia: 'procesador', hoja: `${suya}/trapframe` };
    case 'usuario':
    case 'guardado':
    case 'en-el-nucleo':
    case 'planificador':
      return null;
  }
}

/** `swtch` solo mueve los que una función tiene que conservar. */
const LOS_DE_SWTCH: readonly Registro[] = ['sp', 'ra', 's0'];

/** Los registros de la mudanza, de uno en uno y con lo que lleva dentro cada uno. */
export function viajesDe(anterior: Estado, estado: Estado): readonly Viaje[] {
  const mudanza = mudanzaDe(anterior, estado);
  if (mudanza === null) return [];
  const { hacia, hoja } = mudanza;
  const cuales = hoja.endsWith('context') ? LOS_DE_SWTCH : REGISTROS;
  // Al entrar, el `pc` del programa ya lo ha apuntado el procesador: en su registro hay otra cosa.
  const lleva = hacia === 'procesador' ? estado.registros : anterior.registros;
  const tenia = estado.procesos.find(({ pid }) => pid === estado.actual)?.tenia;
  const cada = 0.08;
  return cuales.map((registro, lugar) => {
    const enElProcesador = `procesador/${registro}`;
    const que = registro === 'pc' && hacia === 'memoria' ? (tenia?.pc ?? lleva.pc) : lleva[registro];
    return {
      ...(hacia === 'memoria'
        ? { desde: enElProcesador, hacia: hoja }
        : { desde: hoja, hacia: enElProcesador }),
      que,
      tramo: [lugar * cada, 0.95 - (cuales.length - 1 - lugar) * cada] as const,
    };
  });
}
