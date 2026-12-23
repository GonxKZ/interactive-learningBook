/** Qué piezas de una mesa cambian de un estado a otro: las que cita la narración de ese paso. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

export interface Anatomia<Estado> {
  readonly piezas: (estado: Estado) => readonly IdPieza[];
  readonly examinar: (estado: Estado, id: IdPieza) => PiezaViva | null;
}

type Examinar<Estado> = Anatomia<Estado>['examinar'];

/** De los estados más viejos no se guardan sus piezas: ocuparían mucho más que ellos. */
const ESTADOS_QUE_SE_RECUERDAN = 4;

/**
 * La misma función, que se acuerda de las piezas de los últimos estados que le han enseñado. Dar un paso las
 * mira todas para saber cuáles cambian, y dibujarlo las vuelve a pedir.
 */
export function recordarPiezas<Estado>(examinar: Examinar<Estado>): Examinar<Estado> {
  const recientes: { readonly estado: Estado; readonly piezas: Map<IdPieza, PiezaViva | null> }[] = [];
  return (estado, id) => {
    let suyas = recientes.find((reciente) => reciente.estado === estado)?.piezas;
    if (suyas === undefined) {
      suyas = new Map();
      recientes.unshift({ estado, piezas: suyas });
      recientes.length = Math.min(recientes.length, ESTADOS_QUE_SE_RECUERDAN);
    }
    const conocida = suyas.get(id);
    if (conocida !== undefined) return conocida;
    const pieza = examinar(estado, id);
    suyas.set(id, pieza);
    return pieza;
  };
}

/** Todas las piezas que existen en un estado, cada una detrás de la que la contiene. */
export function todasLasPiezas<Estado>(
  { piezas, examinar }: Anatomia<Estado>,
  estado: Estado,
): ReadonlyMap<IdPieza, PiezaViva> {
  const encontradas = new Map<IdPieza, PiezaViva>();
  const abrir = (id: IdPieza): void => {
    const pieza = examinar(estado, id);
    if (pieza === null) return;
    encontradas.set(id, pieza);
    pieza.partes.forEach(abrir);
  };
  piezas(estado).forEach(abrir);
  return encontradas;
}

/**
 * Una función que dice qué piezas aparecen, desaparecen o quedan distintas entre dos estados, en el orden
 * en que se recorren.
 *
 * Se acuerda de las piezas del último estado que ha visto: al avanzar paso a paso, el estado de antes es el
 * de después del paso anterior, y no hay que examinarlo otra vez. `parte` es el objeto del estado del que
 * salen esas piezas: si es el mismo, las piezas también lo son.
 */
export function rastrearCambios<Estado>(
  anatomia: Anatomia<Estado>,
  parte: (estado: Estado) => unknown = (estado) => estado,
): (antes: Estado, despues: Estado) => readonly IdPieza[] {
  let ultimo: { readonly de: unknown; readonly piezas: ReadonlyMap<IdPieza, PiezaViva> } | null = null;
  return (antes, despues) => {
    const previas =
      ultimo !== null && ultimo.de === parte(antes) ? ultimo.piezas : todasLasPiezas(anatomia, antes);
    const nuevas = todasLasPiezas(anatomia, despues);
    ultimo = { de: parte(despues), piezas: nuevas };
    return [...new Set([...previas.keys(), ...nuevas.keys()])].filter((id) =>
      haCambiado(previas.get(id) ?? null, nuevas.get(id) ?? null),
    );
  };
}
