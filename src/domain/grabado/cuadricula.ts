/**
 * Quién tiene cerca a quién sobre el papel.
 *
 * En una lámina con miles de copias, casi ninguna se pisa con casi ninguna. Repartidas en casillas, cada una se compara
 * solo con las de las suyas.
 */

/** El rectángulo que ocupa algo en la estampa. */
export type Caja = readonly [x0: number, y0: number, x1: number, y1: number];

interface ConCaja {
  readonly caja: Caja;
}

/** Lado de una casilla, en puntos de la estampa. */
const CASILLA = 24;

const sePisan = (a: Caja, b: Caja): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

export function juntarEn<Clave, Valor>(donde: Map<Clave, Valor[]>, clave: Clave, valor: Valor): void {
  const suyos = donde.get(clave);
  if (suyos === undefined) donde.set(clave, [valor]);
  else suyos.push(valor);
}

/** Lo que se sale del papel va en las casillas del borde. */
export class Cuadricula<Cosa extends ConCaja> {
  /** En cada casilla, por orden de llegada. */
  private readonly casillas = new Map<number, { readonly cosa: Cosa; readonly numero: number }[]>();
  private readonly columnas: number;
  private readonly filas: number;
  private puestos = 0;

  constructor({ ancho, alto }: { readonly ancho: number; readonly alto: number }) {
    this.columnas = Math.ceil(ancho / CASILLA);
    this.filas = Math.ceil(alto / CASILLA);
  }

  /** Cuántas han llegado, estén o no: la siguiente llevará este número. */
  get cuantos(): number {
    return this.puestos;
  }

  poner(cosa: Cosa): void {
    for (const casilla of this.deLa(cosa.caja))
      juntarEn(this.casillas, casilla, { cosa, numero: this.puestos });
    this.puestos += 1;
  }

  quitar(cosa: Cosa): void {
    for (const casilla of this.deLa(cosa.caja))
      this.casillas.set(
        casilla,
        (this.casillas.get(casilla) ?? []).filter((una) => una.cosa !== cosa),
      );
  }

  /** Las que se pisan con esta en el papel, por orden de llegada, contando desde el número `desde`. */
  cercaDe({ caja }: ConCaja, desde = 0): readonly (readonly [numero: number, cosa: Cosa])[] {
    const halladas = new Map<number, Cosa>();
    for (const casilla of this.deLa(caja)) {
      const suyas = this.casillas.get(casilla) ?? [];
      // De la última a la primera: casi siempre se piden solo las nuevas.
      for (const { cosa, numero } of suyas.toReversed()) {
        if (numero < desde) break;
        if (sePisan(caja, cosa.caja)) halladas.set(numero, cosa);
      }
    }
    return [...halladas].sort(([a], [b]) => a - b);
  }

  private *deLa([x0, y0, x1, y1]: Caja): Generator<number> {
    const en = (n: number, cuantas: number): number =>
      Math.min(cuantas - 1, Math.max(0, Math.floor(n / CASILLA)));
    for (let y = en(y0, this.filas); y <= en(y1, this.filas); y += 1)
      for (let x = en(x0, this.columnas); x <= en(x1, this.columnas); x += 1) yield y * this.columnas + x;
  }
}
