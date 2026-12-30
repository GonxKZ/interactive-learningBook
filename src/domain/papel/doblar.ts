/**
 * Doblar una hoja de papel recortada.
 *
 * El papel no se estira: cada paño entre dos pliegues se mueve entero. Un pliegue levanta todo lo que tiene a su
 * izquierda, con los pliegues que haya allí, así que se escriben desde el paño que se queda en la mesa hacia fuera.
 * Las reglas para escribir una hoja están en su tipo, y `defectosDeHoja` dice cuál no se cumple.
 * La arista de un doblez no es viva: se reparte en unos cuantos quiebros muy juntos, y recoge la luz como el papel.
 */
import { alcances, SOLO } from '../grabado/renglones.ts';
import type { Alcance } from '../grabado/renglones.ts';
import { anchoDeLetra } from '../montaje/camara.ts';
import type { Hoja, Impreso, V3 } from '../montaje/montaje.ts';

export type Plano = readonly [x: number, z: number];

/** Un trozo plano de papel ya doblado. */
export interface Pano {
  readonly esquinas: readonly V3[];
  readonly normal: V3;
  /** Dónde estaba antes de doblar. */
  readonly plano: readonly Plano[];
}

export interface LetreroDoblado {
  readonly impreso: Impreso;
  /** Abajo a la izquierda, abajo a la derecha, arriba a la derecha y arriba a la izquierda. */
  readonly esquinas: readonly [V3, V3, V3, V3];
  readonly normal: V3;
  /** Dónde están los textos del borde de su grupo, que se leen a la vez que él. */
  readonly alcance: Alcance;
}

export interface HojaDoblada {
  /** La cara de arriba. */
  readonly haz: readonly Pano[];
  readonly enves: readonly Pano[];
  /** El grosor del papel, en su contorno y en sus ventanas. */
  readonly canto: readonly Pano[];
  readonly letreros: readonly LetreroDoblado[];
}

interface Quiebro {
  readonly por: Plano;
  /** Hacia la izquierda de la recta, de largo 1. */
  readonly lado: Plano;
  readonly seno: number;
  readonly coseno: number;
  /** Tangente de medio quiebro: lo que se abre o se cierra el borde común de dos paños por cada altura. */
  readonly inglete: number;
}

const QUIEBROS = 6;
/** Lo que ocupa un doblez en el plano, en grosores del papel, si la hoja no dice otra cosa. */
export const ANCHO_DE_DOBLEZ = 5;
const RADIANES = Math.PI / 180;

function quiebrosDe(hoja: Hoja, grosor: number): readonly Quiebro[] {
  return (hoja.pliegues ?? []).flatMap(({ de, a, grados, ancho: grosores = ANCHO_DE_DOBLEZ }) => {
    const [dx, dz] = [a[0] - de[0], a[1] - de[1]];
    const largo = Math.hypot(dx, dz);
    // Dos puntos iguales no dicen por dónde se dobla.
    if (largo === 0) return [];
    const lado: Plano = [dz / largo, -dx / largo];
    const angulo = (grados * RADIANES) / QUIEBROS;
    const ancho = grosor * grosores;
    return Array.from({ length: QUIEBROS }, (_, i): Quiebro => {
      const d = ((i + 0.5) / QUIEBROS - 0.5) * ancho;
      return {
        por: [de[0] + lado[0] * d, de[1] + lado[1] * d],
        lado,
        seno: Math.sin(angulo),
        coseno: Math.cos(angulo),
        inglete: Math.tan(angulo / 2),
      };
    });
  });
}

/** Lo que un punto de la hoja queda a la izquierda de un quiebro. */
const aLaIzquierda = ({ por, lado }: Quiebro, [x, z]: Plano): number =>
  (x - por[0]) * lado[0] + (z - por[1]) * lado[1];

function centroDe(puntos: readonly Plano[]): Plano {
  let [x, z] = [0, 0];
  for (const p of puntos) {
    x += p[0];
    z += p[1];
  }
  return [x / puntos.length, z / puntos.length];
}

/**
 * El giro que le toca a un paño: el de todos los quiebros que lo tienen a su izquierda, del último al primero. Los
 * puntos que están en la recta de un quiebro son de los dos paños: van a donde se cortan sus caras, y no queda rendija.
 */
function giroPara(
  quiebros: readonly Quiebro[],
  pano: readonly Plano[],
  grosor: number,
): (p: V3, esDireccion?: boolean) => V3 {
  const centro = centroDe(pano);
  const alReves = quiebros.toReversed();
  return (p, esDireccion = false) => {
    let [x, y, z] = p;
    const h = esDireccion ? 0 : grosor / 2;
    for (const quiebro of alReves) {
      const { por, lado, seno, coseno, inglete } = quiebro;
      const alto = y - h;
      if (!esDireccion && Math.abs(aLaIzquierda(quiebro, [p[0], p[2]])) < grosor * 1e-6) {
        x -= lado[0] * alto * inglete;
        z -= lado[1] * alto * inglete;
        continue;
      }
      if (aLaIzquierda(quiebro, centro) <= 0) continue;
      const [px, pz] = esDireccion ? [0, 0] : por;
      const l = (x - px) * lado[0] + (z - pz) * lado[1];
      const avance = l * coseno - alto * seno - l;
      x += lado[0] * avance;
      z += lado[1] * avance;
      y = h + l * seno + alto * coseno;
    }
    return [x, y, z];
  };
}

/** Parte un polígono convexo por una recta, y deja los dos trozos. */
function partir(trozo: readonly Plano[], quiebro: Quiebro): readonly (readonly Plano[])[] {
  const izquierda: Plano[] = [];
  const derecha: Plano[] = [];
  trozo.forEach((p, i) => {
    const q = trozo[(i + 1) % trozo.length] ?? p;
    const [dp, dq] = [aLaIzquierda(quiebro, p), aLaIzquierda(quiebro, q)];
    if (dp >= 0) izquierda.push(p);
    if (dp <= 0) derecha.push(p);
    if (dp * dq >= 0) return;
    const t = dp / (dp - dq);
    const corte: Plano = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    izquierda.push(corte);
    derecha.push(corte);
  });
  return [izquierda, derecha].filter((lado) => lado.length > 2 && Math.abs(areaPlana(lado)) > 1e-12);
}

export function areaPlana(puntos: readonly Plano[]): number {
  let total = 0;
  puntos.forEach((p, i) => {
    const q = puntos[(i + 1) % puntos.length] ?? p;
    total += p[0] * q[1] - q[0] * p[1];
  });
  return total / 2;
}

const giro = (a: Plano, b: Plano, c: Plano): number =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const mismo = (a: Plano, b: Plano): boolean => a[0] === b[0] && a[1] === b[1];

/** Si el segmento de `p` a `q` atraviesa algún lado del lazo que no toque sus puntas. */
function corta(lazo: readonly Plano[], p: Plano, q: Plano): boolean {
  return lazo.some((a, k) => {
    const b = lazo[(k + 1) % lazo.length] ?? a;
    if (mismo(a, p) || mismo(b, p) || mismo(a, q) || mismo(b, q)) return false;
    return giro(p, q, a) * giro(p, q, b) <= 0 && giro(a, b, p) * giro(a, b, q) <= 0;
  });
}

/** Si al salir del vértice `i` hacia `q` se entra en el papel, que queda a la izquierda del lazo. */
function porElPapel(lazo: readonly Plano[], i: number, q: Plano): boolean {
  const p = lazo[i] ?? q;
  const [antes, despues] = [lazo.at(i - 1) ?? p, lazo[(i + 1) % lazo.length] ?? p];
  const [uno, otro] = [giro(antes, p, q) > 0, giro(p, despues, q) > 0];
  return giro(antes, p, despues) > 0 ? uno && otro : uno || otro;
}

/** Une cada ventana al contorno con un corte de ida y vuelta, para tener un solo borde. */
function coser(contorno: readonly Plano[], huecos: readonly (readonly Plano[])[]): Plano[] {
  let borde = areaPlana(contorno) > 0 ? [...contorno] : contorno.toReversed();
  const ventanas = huecos
    .map((h) => (areaPlana(h) < 0 ? [...h] : h.toReversed()))
    .sort((a, b) => Math.max(...b.map((p) => p[0])) - Math.max(...a.map((p) => p[0])));
  for (const ventana of ventanas) {
    let puente: { readonly i: number; readonly j: number; readonly largo: number } | null = null;
    for (const [i, p] of borde.entries()) {
      for (const [j, q] of ventana.entries()) {
        const largo = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (puente !== null && largo >= puente.largo) continue;
        // Donde ya hay cosido un puente, el mismo punto está dos veces, y solo una da a este lado.
        if (!porElPapel(borde, i, q) || !porElPapel(ventana, j, p)) continue;
        if (![borde, ...ventanas].some((lazo) => corta(lazo, p, q))) puente = { i, j, largo };
      }
    }
    if (puente === null) continue;
    borde = [
      ...borde.slice(0, puente.i + 1),
      ...ventana.slice(puente.j),
      ...ventana.slice(0, puente.j + 1),
      ...borde.slice(puente.i),
    ];
  }
  return borde;
}

/** Parte un recorte con ventanas en triángulos, quitando orejas. */
export function triangular(
  contorno: readonly Plano[],
  huecos: readonly (readonly Plano[])[],
): readonly (readonly Plano[])[] {
  const borde = coser(contorno, huecos);
  const salida: Plano[][] = [];
  while (borde.length > 3) {
    let mejor = -1;
    for (let i = 0; i < borde.length && mejor < 0; i += 1) {
      const [a, b, c] = [borde.at(i - 1), borde[i], borde[(i + 1) % borde.length]];
      if (a === undefined || b === undefined || c === undefined || giro(a, b, c) < 0) continue;
      // Estorba lo que cae dentro o justo en el corte; lo que toca los otros dos lados ya los tocaba antes.
      const libre =
        giro(a, b, c) === 0 ||
        borde.every(
          (p) =>
            mismo(p, a) ||
            mismo(p, b) ||
            mismo(p, c) ||
            giro(a, b, p) <= 0 ||
            giro(b, c, p) <= 0 ||
            giro(c, a, p) < 0,
        );
      if (libre) mejor = i;
    }
    // Un contorno que se cruza consigo mismo no tiene orejas: se corta por cualquier sitio antes que no acabar.
    const i = Math.max(0, mejor);
    const [a, b, c] = [borde.at(i - 1), borde[i], borde[(i + 1) % borde.length]];
    if (a !== undefined && b !== undefined && c !== undefined && giro(a, b, c) !== 0) salida.push([a, b, c]);
    borde.splice(i, 1);
  }
  if (borde.length === 3) salida.push(borde);
  return salida;
}

function trozosDe(
  poligonos: readonly (readonly Plano[])[],
  quiebros: readonly Quiebro[],
): readonly (readonly Plano[])[] {
  let trozos = poligonos;
  for (const quiebro of quiebros) trozos = trozos.flatMap((trozo) => partir(trozo, quiebro));
  return trozos;
}

export function doblar(hoja: Hoja, grosor: number): HojaDoblada {
  const quiebros = quiebrosDe(hoja, grosor);
  const cara =
    (alto: number, sentido: 1 | -1) =>
    (plano: readonly Plano[]): Pano => {
      const girar = giroPara(quiebros, plano, grosor);
      return {
        esquinas: plano.map(([x, z]) => girar([x, alto, z])),
        normal: girar([0, sentido, 0], true),
        plano,
      };
    };
  const trozos = trozosDe(triangular(hoja.contorno, hoja.huecos ?? []), quiebros);

  const canto: Pano[] = [];
  const lazos = [
    ...[hoja.contorno].map((l) => (areaPlana(l) > 0 ? l : l.toReversed())),
    ...(hoja.huecos ?? []).map((l) => (areaPlana(l) < 0 ? l : l.toReversed())),
  ];
  for (const lazo of lazos) {
    lazo.forEach((a, i) => {
      const b = lazo[(i + 1) % lazo.length] ?? a;
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (largo === 0) return;
      const cortes = quiebros
        .map((q) => {
          const [da, db] = [aLaIzquierda(q, a), aLaIzquierda(q, b)];
          return da * db < 0 ? da / (da - db) : 0;
        })
        .filter((t) => t > 0)
        .sort((x, y) => x - y);
      const en = (t: number): Plano => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      [0, ...cortes].forEach((t, k) => {
        const plano = [en(t), en(cortes[k] ?? 1)];
        const [p = a, q = b] = plano;
        const girar = giroPara(quiebros, plano, grosor);
        canto.push({
          esquinas: [
            girar([p[0], 0, p[1]]),
            girar([q[0], 0, q[1]]),
            girar([q[0], grosor, q[1]]),
            girar([p[0], grosor, p[1]]),
          ],
          normal: girar([(b[1] - a[1]) / largo, 0, -(b[0] - a[0]) / largo], true),
          plano,
        });
      });
    });
  }

  const impresos = hoja.impresos ?? [];
  // Cada paño queda en una cara distinta, y se lee por su lado.
  const suPano = ({ en }: Impreso): string =>
    quiebros.map((uno) => (aLaIzquierda(uno, en) > 0 ? 1 : 0)).join('');
  const hastaDonde = alcances(impresos, suPano);
  const letreros = impresos.map((impreso, i): LetreroDoblado => {
    const [x, z] = impreso.en;
    const [w, h] = [anchoDeLetra(impreso.texto, impreso.cuerpo) / 2, impreso.cuerpo / 2];
    const girar = giroPara(quiebros, [impreso.en], grosor);
    return {
      impreso,
      esquinas: [
        girar([x - w, grosor, z + h]),
        girar([x + w, grosor, z + h]),
        girar([x + w, grosor, z - h]),
        girar([x - w, grosor, z - h]),
      ],
      normal: girar([0, 1, 0], true),
      alcance: hastaDonde[i] ?? SOLO,
    };
  });
  return { haz: trozos.map(cara(grosor, 1)), enves: trozos.map(cara(0, -1)), canto, letreros };
}
