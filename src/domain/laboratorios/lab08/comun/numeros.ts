/** Números que pide el lector, llevados a algo que las mesas saben simular. */

const acotar = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, Number.isNaN(valor) ? minimo : valor));

/** La potencia de dos más cercana por abajo, entre dos que también lo son. */
export function potenciaDeDos(valor: number, minimo: number, maximo: number): number {
  return 2 ** Math.floor(Math.log2(acotar(valor, minimo, maximo)));
}

export function enteroEntre(valor: number, minimo: number, maximo: number): number {
  return Math.trunc(acotar(valor, minimo, maximo));
}

/** `desde`, `desde + 1`, …, `hasta - 1`. */
export function rango(desde: number, hasta: number): readonly number[] {
  return Array.from({ length: Math.max(0, hasta - desde) }, (_, orden) => desde + orden);
}
