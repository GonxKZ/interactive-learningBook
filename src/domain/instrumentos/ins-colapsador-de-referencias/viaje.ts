/** Por dónde pasa cada maleta, y cómo está todo después de cada parada. */
import type { Configuracion, Estado, Fase } from './estado.ts';
import { deducir, entregar, hayDos, juntar, loQueHaceFacturar, MOLDES, seLiga } from './reglas.ts';
import type { Entregada, Tipo } from './reglas.ts';

export interface Viaje {
  readonly t: Tipo;
  readonly parametro: Tipo;
  /** Si al poner `T` en el parámetro quedan dos referencias seguidas. */
  readonly seJuntan: boolean;
  readonly entra: boolean;
  /** Lo que se entrega, o `null` si no se entrega nada o si no compila. */
  readonly entregada: Entregada | null;
  readonly facturar: 'copia' | 'mueve' | null;
}

export function viajeDe({ argumento, parametro, entrega }: Configuracion): Viaje {
  const t = deducir(argumento, parametro);
  const tipo = juntar(t, MOLDES[parametro]);
  const entra = seLiga(argumento, parametro);
  const entregada = entrega === null || !entra ? null : entregar(entrega, t, tipo);
  return {
    t,
    parametro: tipo,
    seJuntan: hayDos(t, MOLDES[parametro]),
    entra,
    entregada,
    facturar: entregada === null ? null : loQueHaceFacturar(entregada),
  };
}

/** Las paradas de una maleta. Si algo no compila, no hay más. */
export function fasesDe(configuracion: Configuracion): readonly Fase[] {
  const { t, seJuntan, entra, entregada } = viajeDe(configuracion);
  const { entrega } = configuracion;
  const alRecibir: readonly Fase[] = [
    'mirar',
    'deducir',
    'poner',
    ...(seJuntan ? (['juntar'] as const) : []),
    'ligar',
  ];
  if (!entra || entrega === null) return alRecibir;
  if (entregada === null) return [...alRecibir, 'entregar'];
  const otraVez = entrega === 'forward' && t.ref > 0;
  return [...alRecibir, 'entregar', ...(otraVez ? (['juntar-la-entrega'] as const) : []), 'facturar'];
}

export const hecha = (estado: Estado, fase: Fase): boolean =>
  fasesDe(estado).slice(0, estado.hechas).includes(fase);

/** La última que se ha hecho, o `null` al empezar. */
export const ultima = (estado: Estado): Fase | null => fasesDe(estado)[estado.hechas - 1] ?? null;

/** Dónde se ha parado el compilador, si no compila y ya se ha llegado ahí. */
export function noCompila(estado: Estado): 'ligar' | 'entregar' | null {
  const { entra, entregada } = viajeDe(estado);
  if (!entra) return hecha(estado, 'ligar') ? 'ligar' : null;
  return estado.entrega !== null && entregada === null && hecha(estado, 'entregar') ? 'entregar' : null;
}

/** ¿Le han sacado lo que llevaba a la maleta que se pasó? */
export function vacia(estado: Estado): boolean {
  const { argumento, parametro } = estado;
  const esOtra = MOLDES[parametro].ref === 0;
  // Con un parámetro que es otra maleta, a esta solo la toca la que se hace al llamar.
  if (esOtra) return argumento === 'movida' && hecha(estado, 'ligar');
  return viajeDe(estado).facturar === 'mueve' && hecha(estado, 'facturar');
}
