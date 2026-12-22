/**
 * Cómo tiene que verse una lámina en cada momento, sin decir con qué se dibuja.
 *
 * De lo que el lector está mirando sale un aspecto: qué pieza se destaca, cuáles se relacionan con ella,
 * qué vínculos se trazan y hasta dónde, qué se ha quitado y qué ha caído. Quien dibuja lo enseña a su
 * manera, en SVG, en un lienzo o subrayando código, y no vuelve a deducir nada.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Anatomia, IndiceDeAnatomia } from './anatomia.ts';
import { extremoVisible, legibles, vinculosALaVista } from './exploracion.ts';
import type { Exploracion, Extremo } from './exploracion.ts';
import { caidasSin } from './quitar.ts';
import type { CausaDeCaida } from './quitar.ts';
import type { TipoDeRelacion } from './relacion.ts';

export interface VinculoDelAspecto {
  /** Posición de la relación en `anatomia.relaciones`. */
  readonly relacion: number;
  readonly tipo: TipoDeRelacion;
  /** Hasta dónde llega la línea por cada lado: la pieza, la que la esconde, o el marco de la vista. */
  readonly desde: Extremo;
  readonly hacia: Extremo;
}

export interface PasoALaVista {
  readonly recorrido: string;
  /** Desde cero. */
  readonly numero: number;
  readonly pieza: IdPieza;
  /** Pieza del paso anterior; `null` en el primero. */
  readonly anterior: IdPieza | null;
  /** Relación por la que se llega desde el paso anterior, en cualquiera de los dos sentidos, si la hay. */
  readonly por: number | null;
}

export interface Aspecto {
  /** Pieza abierta; `null` es el dibujo entero. */
  readonly vista: IdPieza | null;
  /** Piezas que forman la vista, en el orden de la leyenda. Son las que se recorren con el teclado. */
  readonly tocables: readonly IdPieza[];
  /** Su ficha está abierta. */
  readonly elegida: IdPieza | null;
  /** El lector la tiene debajo del puntero o del foco del teclado, aquí o en el texto que la nombra. */
  readonly senalada: IdPieza | null;
  /** La elegida o, si no hay ninguna, la señalada. El dibujo la destaca y atenúa lo que no es vecina suya. */
  readonly foco: IdPieza | null;
  /** Vista en la que se trazan los vínculos del foco. Es otra si el foco está dentro de una pieza cerrada. */
  readonly vistaDelFoco: IdPieza | null;
  /** Piezas que se iluminan con el foco: las del otro lado de sus vínculos, o la que las esconde. */
  readonly vecinas: ReadonlySet<IdPieza>;
  /** Los del foco. No se enseña ningún otro. */
  readonly vinculos: readonly VinculoDelAspecto[];
  /** De ellos, el que el lector está tocando, por su posición en `anatomia.relaciones`. */
  readonly relacion: number | null;
  /** Las que el lector ha quitado para ver qué pasa. */
  readonly quitadas: ReadonlySet<IdPieza>;
  /** Las que han dejado de funcionar por eso, y por qué. */
  readonly caidas: ReadonlyMap<IdPieza, CausaDeCaida>;
  readonly paso: PasoALaVista | null;
}

function vistaDe(foco: IdPieza | null, estado: Exploracion, indice: IndiceDeAnatomia): IdPieza | null {
  if (foco === null || foco === estado.vista) return estado.vista;
  return indice.pieza(foco)?.padre ?? null;
}

function pasoDe({ recorrido }: Exploracion, anatomia: Anatomia): PasoALaVista | null {
  const pasos = anatomia.recorridos.find(({ id }) => id === recorrido?.id)?.pasos;
  if (recorrido === null || pasos === undefined) return null;
  const pieza = pasos[recorrido.paso]?.pieza;
  if (pieza === undefined) return null;
  const anterior = pasos[recorrido.paso - 1]?.pieza ?? null;
  const por = anatomia.relaciones.findIndex(
    ({ desde, hacia, enLamina }) =>
      enLamina === undefined &&
      ((desde === anterior && hacia === pieza) || (desde === pieza && hacia === anterior)),
  );
  return { recorrido: recorrido.id, numero: recorrido.paso, pieza, anterior, por: por === -1 ? null : por };
}

export function aspectoDe(estado: Exploracion, anatomia: Anatomia, indice: IndiceDeAnatomia): Aspecto {
  const foco = estado.elegida ?? estado.senalada;
  const vistaDelFoco = vistaDe(foco, estado, indice);
  const aLaVista = vinculosALaVista({ ...estado, vista: vistaDelFoco }, indice);
  const vinculos = aLaVista.map(({ vinculo: { relacion } }) => ({
    relacion: anatomia.relaciones.indexOf(relacion),
    tipo: relacion.tipo,
    desde: extremoVisible(relacion.desde, vistaDelFoco, indice),
    hacia: extremoVisible(relacion.hacia, vistaDelFoco, indice),
  }));
  return {
    vista: estado.vista,
    tocables: legibles(estado, indice),
    elegida: estado.elegida,
    senalada: estado.senalada,
    foco,
    vistaDelFoco,
    vecinas: new Set(
      aLaVista.flatMap(({ extremo }) =>
        extremo.tipo === 'pieza' || extremo.tipo === 'dentro' ? [extremo.id] : [],
      ),
    ),
    vinculos,
    relacion: vinculos.some(({ relacion }) => relacion === estado.relacion) ? estado.relacion : null,
    quitadas: new Set(estado.quitadas),
    caidas: caidasSin(indice, estado.quitadas),
    paso: pasoDe(estado, anatomia),
  };
}
