/**
 * Cuerpos convexos: con ellos se decide qué tapa a qué. Un rayo entra en un convexo y sale de él una sola vez, y un
 * plano lo parte en dos que también lo son.
 */
import type { V3 } from '../montaje/montaje.ts';
import { cruz, largo, mas, punto, unidad } from './geometria.ts';

/** Lo que queda detrás de un plano: los puntos con `normal · p` menor o igual que `lejos`. */
export interface Semiespacio {
  readonly normal: V3;
  readonly lejos: number;
}

export interface Convexo {
  readonly caras: readonly (readonly V3[])[];
  readonly planos: readonly Semiespacio[];
}

const alReves = ([x, y, z]: V3): V3 => [-x, -y, -z];

/** Por sus caras, con la normal hacia fuera. */
export const convexoDe = (
  caras: readonly { readonly esquinas: readonly V3[]; readonly normal: V3 }[],
): Convexo => ({
  caras: caras.map(({ esquinas }) => esquinas),
  planos: caras.flatMap(({ esquinas: [p], normal }) =>
    p === undefined ? [] : [{ normal, lejos: punto(normal, p) }],
  ),
});

/** Un trozo de papel: un polígono convexo sin grosor, con sus dos caras y un plano por cada borde. */
export function lamina(esquinas: readonly V3[], normal: V3): Convexo {
  const [p = [0, 0, 0]] = esquinas;
  const centro = esquinas.reduce<V3>((suma, q) => mas(suma, q, 1 / esquinas.length), [0, 0, 0]);
  const bordes = esquinas.flatMap((a, i): Semiespacio[] => {
    const b = esquinas[(i + 1) % esquinas.length] ?? a;
    const de = cruz(mas(b, a, -1), normal);
    if (largo(de) < 1e-12) return [];
    const suya = unidad(de);
    // Hacia fuera, venga la lista en el sentido que venga.
    const fuera = punto(suya, mas(centro, a, -1)) > 0 ? alReves(suya) : suya;
    return [{ normal: fuera, lejos: punto(fuera, a) }];
  });
  return {
    caras: [esquinas],
    planos: [
      { normal, lejos: punto(normal, p) },
      { normal: alReves(normal), lejos: -punto(normal, p) },
      ...bordes,
    ],
  };
}

/** Por dónde entra y sale una recta, en veces `hacia`. `null` si no lo toca. */
export function atravesar(
  { planos }: Convexo,
  desde: V3,
  hacia: V3,
): readonly [entra: number, sale: number] | null {
  let [entra, sale] = [-Infinity, Infinity];
  for (const { normal, lejos } of planos) {
    const avanza = punto(normal, hacia);
    const queda = lejos - punto(normal, desde);
    if (Math.abs(avanza) < 1e-12) {
      if (queda < -1e-9) return null;
    } else if (avanza < 0) entra = Math.max(entra, queda / avanza);
    else sale = Math.min(sale, queda / avanza);
  }
  // Una lámina no tiene grosor: entra y sale por el mismo sitio, salvo el redondeo.
  return entra <= sale + 1e-9 * (1 + Math.abs(sale)) ? [entra, sale] : null;
}

/** Los puntos de un corte, en orden alrededor de su centro. */
function ordenados(puntos: readonly V3[], normal: V3): readonly V3[] {
  const [primero] = puntos;
  if (primero === undefined) return [];
  const centro = puntos.reduce<V3>((suma, p) => mas(suma, p, 1 / puntos.length), [0, 0, 0]);
  const u = unidad(mas(primero, centro, -1));
  const v = cruz(normal, u);
  const angulo = (p: V3): number => Math.atan2(punto(mas(p, centro, -1), v), punto(mas(p, centro, -1), u));
  return [...puntos].sort((a, b) => angulo(a) - angulo(b));
}

/** Lo que queda de un polígono al lado de dentro de un plano. */
export function recortarPor(poligono: readonly V3[], { normal, lejos }: Semiespacio): readonly V3[] {
  return poligono.flatMap((a, i): V3[] => {
    const b = poligono[(i + 1) % poligono.length] ?? a;
    const [da, db] = [punto(normal, a) - lejos, punto(normal, b) - lejos];
    const cruza = da < 0 !== db < 0 && da !== db;
    return [...(da <= 0 ? [a] : []), ...(cruza ? [mas(a, mas(b, a, -1), da / (da - db))] : [])];
  });
}

/**
 * Lo que queda a un lado y al otro de un plano. `null` donde no queda nada, o tan poco que no llega a `holgura`: lo que
 * se apoya justo en un plano no lo cruza.
 */
export function partir(
  convexo: Convexo,
  { normal, lejos }: Semiespacio,
  holgura: number,
): { readonly dentro: Convexo | null; readonly fuera: Convexo | null } {
  const alturas = convexo.caras.flatMap((cara) => cara.map((p) => punto(normal, p) - lejos));
  if (alturas.length === 0) return { dentro: null, fuera: null };
  if (Math.max(...alturas) <= holgura) return { dentro: convexo, fuera: null };
  if (Math.min(...alturas) >= -holgura) return { dentro: null, fuera: convexo };

  const lado = (signo: 1 | -1): Convexo => {
    const corte: V3[] = [];
    const caras = convexo.caras.flatMap((cara): (readonly V3[])[] => {
      const queda: V3[] = [];
      cara.forEach((a, i) => {
        const b = cara[(i + 1) % cara.length] ?? a;
        const [da, db] = [signo * (punto(normal, a) - lejos), signo * (punto(normal, b) - lejos)];
        if (da <= 0) queda.push(a);
        if (da < 0 !== db < 0 && da !== db) {
          const cruce = mas(a, mas(b, a, -1), da / (da - db));
          queda.push(cruce);
          corte.push(cruce);
        }
      });
      return queda.length > 2 ? [queda] : [];
    });
    const haciaFuera: V3 = signo === 1 ? normal : alReves(normal);
    const tapa = convexo.caras.length > 1 && corte.length > 2 ? [ordenados(corte, haciaFuera)] : [];
    return {
      caras: [...caras, ...tapa],
      planos: [...convexo.planos, { normal: haciaFuera, lejos: signo * lejos }],
    };
  };
  return { dentro: lado(1), fuera: lado(-1) };
}
