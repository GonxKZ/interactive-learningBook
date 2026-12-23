/** Lo que se dicen la página y el trabajador que busca. Los dos salen del mismo sitio construido. */
import type { Avance, Consulta, Hallazgo } from '#aplicacion/busqueda/buscador.ts';

export type AlTrabajador =
  | { readonly tipo: 'preparar' }
  | { readonly tipo: 'buscar'; readonly numero: number; readonly consulta: Consulta };

export type DelTrabajador =
  /** Con cuántas partes se busca ya. Cero, y un motivo, si no ha llegado ni la primera. */
  | ({ readonly tipo: 'avance' } & Avance)
  | { readonly tipo: 'respuesta'; readonly numero: number; readonly hallazgos: readonly Hallazgo[] }
  | { readonly tipo: 'fallo'; readonly numero: number; readonly motivo: string };

/** Lo que el buscador necesita de un `Worker`. */
export interface Trabajador {
  readonly postMessage: (mensaje: AlTrabajador) => void;
  readonly alOir: (oyente: (evento: { readonly data: unknown }) => void) => void;
  readonly alCaer: (oyente: () => void) => void;
}

const conTipo = (valor: unknown, tipos: readonly string[]): boolean =>
  typeof valor === 'object' &&
  valor !== null &&
  'tipo' in valor &&
  typeof valor.tipo === 'string' &&
  tipos.includes(valor.tipo);

export const esAlTrabajador = (valor: unknown): valor is AlTrabajador =>
  conTipo(valor, ['preparar', 'buscar']);
export const esDelTrabajador = (valor: unknown): valor is DelTrabajador =>
  conTipo(valor, ['avance', 'respuesta', 'fallo']);
