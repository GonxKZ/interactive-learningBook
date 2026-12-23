/**
 * Qué apartados se han leído enteros. Un apartado está leído cuando se han tenido delante todas sus hojas
 * seguidas, desde su título hasta su última línea: saltar al final no vale.
 *
 * Se cuenta en bloques del texto y no en páginas, porque al cambiar la letra o la ventana cada bloque cae en
 * otra.
 */
export interface Extension {
  /** Primera y última página que ocupa, contadas desde 1. */
  readonly desde: number;
  readonly hasta: number;
}

/** Lo que hay en las páginas abiertas, por el lugar de cada bloque en el texto. */
export interface Vista {
  /** El primero que se ve, aunque empiece antes. */
  readonly asoma: number;
  /** El primero que empieza aquí. */
  readonly empieza: number;
  /** El último que acaba aquí. */
  readonly acaba: number;
}

/** Los bloques leídos sin saltarse nada, los dos incluidos. */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

export interface Titulo {
  readonly id: string;
  /** El lugar de su bloque. */
  readonly bloque: number;
}

export function vistaDe(bloques: readonly Extension[], paginas: readonly number[]): Vista {
  const primera = Math.min(...paginas);
  const ultima = Math.max(...paginas);
  const buscar = (cumple: (bloque: Extension) => boolean): number => {
    const lugar = bloques.findIndex(cumple);
    return lugar === -1 ? bloques.length : lugar;
  };
  return {
    asoma: buscar(({ hasta }) => hasta >= primera),
    empieza: buscar(({ desde }) => desde >= primera),
    acaba: bloques.findLastIndex(({ hasta }) => hasta <= ultima),
  };
}

/** Suma lo que se acaba de leer. Si entre lo uno y lo otro queda algo sin ver, se empieza de nuevo. */
export function seguirLeyendo(tramo: Tramo | null, { asoma, empieza, acaba }: Vista): Tramo {
  if (tramo === null || asoma > tramo.hasta + 1 || acaba < tramo.desde - 1)
    return { desde: empieza, hasta: acaba };
  return { desde: Math.min(tramo.desde, empieza), hasta: Math.max(tramo.hasta, acaba) };
}

/** Quien vuelve a donde lo dejó ya había leído su apartado hasta ahí. */
export function retomar(titulos: readonly Titulo[], { asoma }: Vista): Tramo | null {
  const suyo = titulos.findLast(({ bloque }) => bloque <= asoma);
  return suyo === undefined ? null : { desde: suyo.bloque, hasta: asoma - 1 };
}

/** Cada apartado llega hasta el título siguiente, sea del nivel que sea. `total` es cuántos bloques hay. */
export function apartadosLeidos(
  { desde, hasta }: Tramo,
  titulos: readonly Titulo[],
  total: number,
): readonly string[] {
  return titulos.flatMap(({ id, bloque }, lugar) => {
    const fin = (titulos[lugar + 1]?.bloque ?? total) - 1;
    return desde <= bloque && fin <= hasta ? [id] : [];
  });
}
