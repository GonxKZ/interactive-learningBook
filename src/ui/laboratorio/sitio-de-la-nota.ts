/**
 * Dónde se pega la nota de una pieza. La figura no puede crecer, porque movería el texto que viene detrás, así que
 * la nota va encima. Sale donde está mirando quien ha tocado, y deja ver la pieza de la que habla y los mandos con
 * los que se para la historia.
 */

/** De dónde a dónde llega algo, en píxeles contados desde el borde de arriba de la lámina, o de su trozo. */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

interface Lamina {
  /** Lo que mide la lámina entera, con su leyenda. En el libro, el trozo que está en la página de la pieza. */
  readonly alto: number;
  /** La página del libro, si la hay. Una nota más larga que su lámina puede salirse de ella, pero no de la página. */
  readonly pagina: Tramo | null;
  /** El trozo que hay en la pantalla. */
  readonly aLaVista: Tramo;
  readonly nota: number;
  /** Lo que asoma la cinta por encima de la nota. Sin sitio, se vería al final de la página de antes. */
  readonly cinta: number;
  /** Ninguno, si la pieza queda a un lado de la nota. */
  readonly pieza: Tramo | null;
  /** La tira, la rueda y los botones que el dibujo marque con `data-mandos`, si la nota puede caerles encima. */
  readonly mandos: readonly Tramo[];
}

/** Menos de medio píxel es cosa del redondeo. */
const tapa = (arriba: number, nota: number, { desde, hasta }: Tramo): boolean =>
  arriba + 0.5 < hasta && desde + 0.5 < arriba + nota;

/** Lo malo de un sitio, de lo más grave a lo más leve. Cero en todo es un sitio perfecto. */
export function reparos(arriba: number, { aLaVista, nota, pieza, mandos }: Lamina): readonly number[] {
  const seVe = Math.max(0, Math.min(arriba + nota, aLaVista.hasta) - Math.max(arriba, aLaVista.desde));
  return [
    seVe * 2 < nota ? 1 : 0,
    pieza !== null && tapa(arriba, nota, pieza) ? 1 : 0,
    Math.round(nota - seVe),
    mandos.filter((mando) => tapa(arriba, nota, mando)).length,
  ];
}

function esMejor(uno: readonly number[], otro: readonly number[]): boolean {
  const distinto = uno.findIndex((reparo, cual) => reparo !== otro[cual]);
  return distinto !== -1 && (uno[distinto] ?? 0) < (otro[distinto] ?? 0);
}

export function sitioDeLaNota(lamina: Lamina): number {
  const { alto, pagina, aLaVista, nota, cinta, pieza, mandos } = lamina;
  const limites = pagina !== null && cinta + nota > alto ? pagina : { desde: 0, hasta: alto };
  const elMasAlto = limites.desde + cinta;
  const elMasBajo = Math.max(elMasAlto, limites.hasta - nota);
  // Por orden de preferencia: al pie, sobre la leyenda, es donde menos estorba.
  const sitios = [
    alto - nota,
    aLaVista.hasta - nota,
    ...mandos.map(({ desde }) => desde - nota),
    ...(pieza === null ? [] : [pieza.desde - nota, pieza.hasta]),
    ...mandos.map(({ hasta }) => hasta),
    aLaVista.desde,
  ].map((sitio) => Math.min(Math.max(elMasAlto, sitio), elMasBajo));
  return sitios.reduce((mejor, sitio) =>
    esMejor(reparos(sitio, lamina), reparos(mejor, lamina)) ? sitio : mejor,
  );
}
