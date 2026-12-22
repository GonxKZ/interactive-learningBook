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

export interface Candidato extends Ancla {
  /** Por qué lados de la fórmula puede salir su línea. */
  readonly abajo: boolean;
  readonly arriba: boolean;
}

export interface Reparto {
  readonly rotulos: readonly (Rotulo & { readonly abajo: boolean })[];
  /** Cuántos renglones se usan a cada lado. */
  readonly abajo: number;
  readonly arriba: number;
}

const MAS_RENGLONES = 6;
const usados = (rotulos: readonly Rotulo[]): number =>
  rotulos.reduce((mas, { renglon }) => Math.max(mas, renglon + 1), 0);

/**
 * Reparte los nombres por debajo y por encima de la fórmula, con los menos renglones posibles y, si da igual, por
 * debajo. `null` si alguno no tiene sitio por ningún lado.
 */
export function repartirRotulos(candidatos: readonly Candidato[], ancho: number): Reparto | null {
  if (candidatos.some(({ abajo, arriba }) => !abajo && !arriba)) return null;
  const libres = candidatos.flatMap(({ abajo, arriba }, lugar) => (abajo && arriba ? [lugar] : []));
  /** Los que suben de los que pueden elegir. Con muchos se prueban solo dos maneras: ninguno, o uno sí y otro no. */
  const maneras: readonly (readonly number[])[] =
    libres.length > MAS_RENGLONES
      ? [[], libres.filter((_, turno) => turno % 2 === 1)]
      : Array.from({ length: 2 ** libres.length }, (_, manera) =>
          libres.filter((_lugar, turno) => Math.floor(manera / 2 ** turno) % 2 === 1),
        ).sort((una, otra) => una.length - otra.length);

  let mejor: Reparto | null = null;
  for (const suben of maneras) {
    const vaAbajo = candidatos.map(({ abajo }, lugar) => abajo && !suben.includes(lugar));
    const lado = (abajo: boolean) => {
      const suyos = candidatos.flatMap((candidato, lugar) =>
        vaAbajo[lugar] === abajo ? [{ candidato, lugar }] : [],
      );
      const colocados = colocarRotulos(
        suyos.map(({ candidato }) => candidato),
        ancho,
        MAS_RENGLONES,
      );
      return colocados?.map((rotulo, uno) => ({ ...rotulo, abajo, lugar: suyos[uno]?.lugar ?? 0 })) ?? null;
    };
    const [abajo, arriba] = [lado(true), lado(false)];
    if (abajo === null || arriba === null) continue;
    const [bajan, suyos] = [usados(abajo), usados(arriba)];
    if (mejor !== null && bajan + suyos >= mejor.abajo + mejor.arriba) continue;
    mejor = {
      rotulos: [...abajo, ...arriba]
        .sort((uno, otro) => uno.lugar - otro.lugar)
        .map(({ izquierda, renglon, abajo: baja }) => ({ izquierda, renglon, abajo: baja })),
      abajo: bajan,
      arriba: suyos,
    };
  }
  return mejor;
}
