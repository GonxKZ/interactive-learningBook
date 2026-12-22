/**
 * Los rótulos de una lámina de fórmula: de cada símbolo baja una línea hasta su nombre, que va escrito debajo,
 * en el renglón en el que quepa. Ningún nombre pisa a otro y ninguna línea atraviesa un nombre.
 */
export interface Ancla {
  /** De dónde baja la línea. */
  readonly x: number;
  /** Lo que ocupa el nombre, con su margen. */
  readonly ancho: number;
}

export interface Rotulo {
  readonly izquierda: number;
  /** 0 es el renglón de arriba, el más cercano a la fórmula. */
  readonly renglon: number;
}

const dentro = (izquierda: number, ancho: number, x: number): boolean =>
  x > izquierda && x < izquierda + ancho;

/**
 * `null` si no hay manera en esos renglones. Cada nombre empieza en su línea, salvo que se salga por la derecha:
 * entonces se corre lo justo.
 */
export function colocarRotulos(
  anclas: readonly Ancla[],
  ancho: number,
  renglones: number,
): readonly Rotulo[] | null {
  const izquierdas = anclas.map(({ x, ancho: suyo }) => Math.max(0, Math.min(x, ancho - suyo)));
  const puestos: number[] = [];

  /** Si el rótulo `uno` en ese renglón no estorba a los que ya están puestos, ni ellos a él. */
  const cabe = (uno: number, renglon: number): boolean =>
    puestos.every((otroRenglon, otro) => {
      const [ancla, suya, izquierda = 0, otraIzquierda = 0] = [
        anclas[uno],
        anclas[otro],
        izquierdas[uno],
        izquierdas[otro],
      ];
      if (ancla === undefined || suya === undefined) return true;
      if (otroRenglon === renglon)
        return izquierda >= otraIzquierda + suya.ancho || otraIzquierda >= izquierda + ancla.ancho;
      // La línea del que está más abajo pasa por el renglón del otro.
      return otroRenglon < renglon
        ? !dentro(otraIzquierda, suya.ancho, ancla.x)
        : !dentro(izquierda, ancla.ancho, suya.x);
    });

  const poner = (uno: number, tope: number): boolean => {
    if (uno === anclas.length) return true;
    for (let renglon = 0; renglon < tope; renglon += 1) {
      if (!cabe(uno, renglon)) continue;
      puestos.push(renglon);
      if (poner(uno + 1, tope)) return true;
      puestos.pop();
    }
    return false;
  };
  for (let tope = 1; tope <= renglones; tope += 1) {
    if (poner(0, tope)) return puestos.map((renglon, uno) => ({ izquierda: izquierdas[uno] ?? 0, renglon }));
  }
  return null;
}
