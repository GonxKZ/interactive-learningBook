/**
 * Lo que se ve al quitar unas piezas, en datos que caben en la página: qué se va con ellas, qué relaciones se
 * quedan sin un extremo y qué deja de funcionar, en qué orden y por qué.
 *
 * Quien dibuja la lámina, en tinta o levantada, lo enseña con esto y no necesita la anatomía delante.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Anatomia, IndiceDeAnatomia } from './anatomia.ts';
import { caidasSin } from './quitar.ts';
import type { CausaDeCaida } from './quitar.ts';
import type { TipoDeRelacion } from './relacion.ts';

/** Una relación entre algo que se ha ido y algo que sigue en el dibujo. */
export interface Suelta {
  /** Posición de la relación en `anatomia.relaciones`. */
  readonly relacion: number;
  readonly tipo: TipoDeRelacion;
  readonly queda: IdPieza;
  readonly falta: IdPieza;
}

type Necesidad = Extract<CausaDeCaida, { tipo: 'necesita' }>;
export type Causa =
  | Exclude<CausaDeCaida, Necesidad>
  /** La relación, por su posición en `anatomia.relaciones`. */
  | (Omit<Necesidad, 'relacion'> & { readonly relacion: number });

/** Una pieza que sigue en el dibujo y ha dejado de funcionar. */
export interface Caida {
  readonly pieza: IdPieza;
  /** Cuándo cae, desde 1. Las que caen a la vez llevan el mismo número. */
  readonly orden: number;
  readonly causa: Causa;
}

export interface Falta {
  /** Las quitadas y todas sus partes. */
  readonly seVan: readonly IdPieza[];
  readonly sueltas: readonly Suelta[];
  /** Primero las que caen antes. */
  readonly caidas: readonly Caida[];
}

export function loQueFaltaSin(
  quitadas: Iterable<IdPieza>,
  { relaciones }: Pick<Anatomia, 'relaciones'>,
  indice: IndiceDeAnatomia,
): Falta {
  /** Cuándo cae cada una. Lo que se va, al principio. */
  const cuando = new Map<IdPieza, number>();
  const delDibujo = [...quitadas].filter((id) => indice.pieza(id) !== null);
  for (const id of delDibujo) cuando.set(id, 0);
  const seVan = new Set(delDibujo);
  const caidas: Caida[] = [];
  for (const [pieza, causa] of caidasSin(indice, delDibujo)) {
    const orden = ordenDe(causa, (id) => cuando.get(id) ?? 0);
    cuando.set(pieza, orden);
    if (orden === 0) seVan.add(pieza);
    else caidas.push({ pieza, orden, causa: enDatos(causa, (una) => relaciones.indexOf(una)) });
  }
  const sueltas = relaciones.flatMap(({ desde, hacia, tipo, enLamina }, relacion): Suelta[] => {
    if (enLamina !== undefined || seVan.has(desde) === seVan.has(hacia)) return [];
    const [queda, falta] = seVan.has(desde) ? [hacia, desde] : [desde, hacia];
    return [{ relacion, tipo, queda, falta }];
  });
  return { seVan: [...seVan], sueltas, caidas };
}

/** Una parte cae con lo que la contiene. Lo demás, justo después de lo que lo sostenía. */
function ordenDe(causa: CausaDeCaida, cuando: (id: IdPieza) => number): number {
  if (causa.tipo === 'parte') return cuando(causa.de);
  if (causa.tipo === 'necesita') return cuando(causa.de) + 1;
  // Un grupo aguanta mientras le queden las justas: lo tumba la primera que ya no puede perder.
  const suyos = causa.perdidos.map(cuando).sort((a, b) => a - b);
  return (suyos[causa.miembros - causa.minimo] ?? 0) + 1;
}

const enDatos = (causa: CausaDeCaida, donde: (una: Necesidad['relacion']) => number): Causa =>
  causa.tipo === 'necesita' ? { ...causa, relacion: donde(causa.relacion) } : causa;
