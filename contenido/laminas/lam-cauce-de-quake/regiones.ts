/**
 * Del reparto de las líneas a recortes de papel. Lo que se ve de una pared son trozos de línea, y aquí se busca el borde de
 * todos juntos: una isla por cada grupo que se toca, con sus huecos.
 */
import type { Pixel } from './imagen.ts';

/** Una franja de la pantalla, con los trozos que caen dentro, de izquierda a derecha y sin tocarse. */
export interface Fila {
  readonly y0: number;
  readonly y1: number;
  readonly trozos: readonly (readonly [desde: number, hasta: number])[];
}
export interface Isla {
  /** Como las agujas del reloj. Los huecos, al revés. */
  readonly contorno: readonly Pixel[];
  readonly huecos: readonly (readonly Pixel[])[];
}

/** Lo que está en unos trozos y no en otros. */
function sinLosDe(unos: Fila['trozos'], otros: Fila['trozos']): Fila['trozos'] {
  return otros.reduce<Fila['trozos']>(
    (quedan, [q0, q1]) =>
      quedan.flatMap(([a, b]): Fila['trozos'] => [
        ...(Math.min(b, q0) > a ? [[a, Math.min(b, q0)] as const] : []),
        ...(b > Math.max(a, q1) ? [[Math.max(a, q1), b] as const] : []),
      ]),
    unos,
  );
}

interface Lado {
  readonly de: Pixel;
  readonly a: Pixel;
}
/** Todos los lados del borde, con lo de dentro siempre a mano derecha. */
function ladosDe(filas: readonly Fila[]): readonly Lado[] {
  const lados: Lado[] = [];
  const entre = (y: number, arriba: Fila['trozos'], abajo: Fila['trozos']): void => {
    for (const [a, b] of sinLosDe(abajo, arriba)) lados.push({ de: [a, y], a: [b, y] });
    for (const [a, b] of sinLosDe(arriba, abajo)) lados.push({ de: [b, y], a: [a, y] });
  };
  let antes: Fila | undefined;
  for (const fila of filas) {
    if (antes !== undefined && antes.y1 !== fila.y0) {
      entre(antes.y1, antes.trozos, []);
      antes = undefined;
    }
    entre(fila.y0, antes?.trozos ?? [], fila.trozos);
    for (const [a, b] of fila.trozos)
      lados.push({ de: [b, fila.y0], a: [b, fila.y1] }, { de: [a, fila.y1], a: [a, fila.y0] });
    antes = fila;
  }
  if (antes !== undefined) entre(antes.y1, antes.trozos, []);
  return lados;
}

const clave = ([x, y]: Pixel): string => `${String(x)} ${String(y)}`;
const rumboDe = ({ de, a }: Lado): Pixel => [Math.sign(a[0] - de[0]), Math.sign(a[1] - de[1])];

/** Los lados, seguidos de punta a punta. Donde dos esquinas se tocan se tuerce a la derecha, y quedan separadas. */
function anillosDe(lados: readonly Lado[]): readonly (readonly Pixel[])[] {
  const salen = new Map<string, Lado[]>();
  for (const lado of lados) salen.set(clave(lado.de), [...(salen.get(clave(lado.de)) ?? []), lado]);
  const anillos: Pixel[][] = [];
  for (const primero of lados) {
    if (!(salen.get(clave(primero.de)) ?? []).includes(primero)) continue;
    const anillo: Pixel[] = [];
    let ahora: Lado | undefined = primero;
    while (ahora !== undefined) {
      const este: Lado = ahora;
      anillo.push(este.de);
      const suyos = salen.get(clave(este.de)) ?? [];
      salen.set(
        clave(este.de),
        suyos.filter((uno) => uno !== este),
      );
      const [rx, ry] = rumboDe(este);
      const siguen = salen.get(clave(este.a)) ?? [];
      // Con la y hacia abajo, torcer a la derecha es pasar de (1, 0) a (0, 1).
      ahora =
        siguen.find((uno) => rumboDe(uno)[0] === -ry && rumboDe(uno)[1] === rx) ??
        siguen.find((uno) => rumboDe(uno)[0] === rx && rumboDe(uno)[1] === ry) ??
        siguen[0];
    }
    anillos.push(anillo);
  }
  return anillos;
}

const areaDe = (anillo: readonly Pixel[]): number =>
  anillo.reduce((suma, [ax, ay], i) => {
    const [bx, by] = anillo[(i + 1) % anillo.length] ?? [ax, ay];
    return suma + (ax * by - bx * ay) / 2;
  }, 0);

/** Lo que se aparta un punto de la recta que pasa por otros dos. */
function seAparta([x, y]: Pixel, [ax, ay]: Pixel, [bx, by]: Pixel): number {
  const largo = Math.hypot(bx - ax, by - ay);
  return largo < 1e-9
    ? Math.hypot(x - ax, y - ay)
    : Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / largo;
}
/** Se quitan los puntos que están en la recta de sus vecinos. */
const sinLosDeEnMedio = (anillo: readonly Pixel[]): readonly Pixel[] =>
  anillo.filter((punto, i) => {
    const [antes, luego] = [anillo.at(i - 1) ?? punto, anillo[(i + 1) % anillo.length] ?? punto];
    return seAparta(punto, antes, luego) > 1e-9;
  });

function dentroDelAnillo(anillo: readonly Pixel[], [x, y]: Pixel): boolean {
  return anillo.reduce((dentro, [ax, ay], i) => {
    const [bx, by] = anillo[(i + 1) % anillo.length] ?? [ax, ay];
    return ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax) ? !dentro : dentro;
  }, false);
}

/** Los grupos de trozos que se tocan por un lado, cada uno con su borde. */
export function islas(filas: readonly Fila[]): readonly Isla[] {
  const anillos = anillosDe(ladosDe(filas)).map(sinLosDeEnMedio);
  const deFuera = anillos.filter((anillo) => areaDe(anillo) > 0);
  const deDentro = anillos.filter((anillo) => areaDe(anillo) < 0);
  return deFuera.map((contorno) => ({
    contorno,
    huecos: deDentro.filter((hueco) => {
      const [[x, y] = [0, 0], [otraX, otraY] = [0, 0]] = hueco;
      // Un punto pegado al borde del hueco por fuera, que es donde está lo que lo rodea.
      const [rx, ry] = [Math.sign(otraX - x), Math.sign(otraY - y)];
      return dentroDelAnillo(contorno, [(x + otraX) / 2 - ry * 1e-3, (y + otraY) / 2 + rx * 1e-3]);
    }),
  }));
}
