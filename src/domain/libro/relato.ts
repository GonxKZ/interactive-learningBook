/**
 * Lo que se lee de una pieza al llegar a ella. Lo escribe una persona, apartado por apartado, con cuatro marcas:
 *
 *   [palabras](pieza)       lleva a otra pieza de la lámina
 *   [palabras](caso:nombre) hace ocurrir un caso
 *   {obra §2.1, p. 3}       de dónde sale lo que se acaba de decir
 *   *word*                  una palabra en inglés
 */
import type { IdPieza } from '../compartido/identificadores.ts';

export interface Apartado {
  /** El primero no lo lleva. */
  readonly titulo?: string;
  readonly parrafos: readonly string[];
}

export interface Relato {
  readonly apartados: readonly Apartado[];
  /** Una pieza que no está dibujada se cuenta mirando esta otra. */
  readonly seVeEn?: IdPieza;
}

export type Trozo =
  | { readonly clase: 'texto' | 'ingles'; readonly texto: string }
  | { readonly clase: 'pieza' | 'caso'; readonly texto: string; readonly id: string }
  | { readonly clase: 'cita'; readonly obra: string; readonly lugar: string };

const MARCA =
  /\[(?<palabras>[^\]]+)\]\((?<caso>caso:)?(?<id>[^)]+)\)|\{(?<obra>[\w-]+) (?<lugar>[^}]+)\}|\*(?<ingles>[^*]+)\*/gu;

export function partir(parrafo: string): readonly Trozo[] {
  const trozos: Trozo[] = [];
  let desde = 0;
  const seguido = (hasta: number): void => {
    const texto = parrafo.slice(desde, hasta);
    const suelta = /[[\]{}*].{0,40}/u.exec(texto);
    if (suelta !== null) throw new Error(`Hay una marca sin cerrar en «${suelta[0]}»`);
    if (texto !== '') trozos.push({ clase: 'texto', texto });
  };
  for (const hallada of parrafo.matchAll(MARCA)) {
    seguido(hallada.index);
    desde = hallada.index + hallada[0].length;
    const { palabras, caso, id, obra, lugar, ingles } = hallada.groups ?? {};
    if (palabras !== undefined && id !== undefined) {
      trozos.push({ clase: caso === undefined ? 'pieza' : 'caso', texto: palabras, id });
    } else if (obra !== undefined && lugar !== undefined) trozos.push({ clase: 'cita', obra, lugar });
    else if (ingles !== undefined) trozos.push({ clase: 'ingles', texto: ingles });
  }
  seguido(parrafo.length);
  return trozos;
}

/** A dónde se puede ir desde un relato, sin repetir. */
export function destinosDe({ apartados }: Relato): {
  readonly piezas: readonly IdPieza[];
  readonly casos: readonly string[];
} {
  const trozos = apartados.flatMap(({ parrafos }) => parrafos.flatMap(partir));
  const de = (clase: 'pieza' | 'caso'): readonly string[] => [
    ...new Set(trozos.flatMap((trozo) => (trozo.clase === clase ? [trozo.id] : []))),
  ];
  return { piezas: de('pieza'), casos: de('caso') };
}
