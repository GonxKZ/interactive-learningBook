/**
 * Cuánto puede crecer un letrero que se queda corto.
 *
 * En una fila de piezas iguales, la letra de las que están más lejos se ve algo más pequeña. Con la página justa, unas
 * llegan a los 9 píxeles y otras se quedan en 8 y medio, y la fila sale a medias. Al letrero que le falta poco se le
 * agranda lo que le falta, si tiene sitio: sin salirse de su cara, sin pisar a otro y sin meterse debajo de una pieza que
 * esté encima.
 *
 * Se mira en todos los pasos de la lámina y vale lo mismo en todos, para que un letrero no cambie de tamaño porque le
 * pase una ficha al lado. Se calcula al construir el libro.
 */
import { cuerposDe } from '../grabado/cuerpos.ts';
import type { Letra } from '../grabado/cuerpos.ts';
import { estaDentro } from '../grabado/geometria.ts';
import { tintaDe } from '../grabado/tinta.ts';
import { largo, punto, resta, unidad } from '../montaje/algebra.ts';
import { niveles } from '../montaje/montaje.ts';
import type { Hoja, Impreso, Montaje, Solido, V3 } from '../montaje/montaje.ts';
import { esquinasDe } from './llamadas.ts';

type Plano = readonly [x: number, z: number];
/** Un rectángulo en una cara: su izquierda, su derecha, su fondo y su frente. */
type Caja = readonly [x0: number, x1: number, z0: number, z1: number];

/** Lo que puede crecer un letrero como mucho. */
export const HASTA = 1.2;
/** Las veces que se parte por la mitad lo que queda por saber: con cinco se acierta con menos de una centésima. */
const INTENTOS = 5;
/** Lo que se deja libre alrededor de la letra, en altos de renglón. */
export const PRUEBA = { aire: 0.04, hilos: true, encima: true };
/** Hasta qué altura sobre la cara, en altos de renglón, una pieza está encima de un letrero y no solo por delante. */
const ENCIMA = 1;

/**
 * Por cada sólido con algún letrero que no puede crecer hasta el tope, cuánto puede cada uno. De los que no están aquí,
 * pueden todos.
 */
export type SinSitio = Readonly<Record<string, readonly number[]>>;

/** Lo que puede crecer un letrero: uno de los impresos de un sólido. Si no se ha calculado, nada. */
export const cuantoCrece = (sinSitio: SinSitio | undefined, solido: string, cual: number): number =>
  sinSitio === undefined ? 1 : (sinSitio[solido]?.[cual] ?? HASTA);

export const impresosDe = (solido: Solido): readonly Impreso[] =>
  (solido.forma === 'hoja' ? solido.hoja.impresos : solido.impresos) ?? [];

const dice = ({ texto }: Impreso): boolean => texto.trim() !== '';
const seTocan = (a: Caja, b: Caja): boolean => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];
const conAire = ([x0, x1, z0, z1]: Caja, aire: number): Caja => [x0 - aire, x1 + aire, z0 - aire, z1 + aire];
const esquinasDeCaja = ([x0, x1, z0, z1]: Caja): readonly Plano[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];

/** Lo que ocupa la letra de un texto `veces` más grande, con el centro de su renglón en `en`. */
function ocupa({ texto, letra, cuerpo }: Impreso, [x, z]: Plano, veces: number): Caja {
  const { ancho, sube, baja } = tintaDe(texto, letra);
  const mide = cuerpo * veces;
  return [x - (ancho / 2) * mide, x + (ancho / 2) * mide, z - sube * mide, z + baja * mide];
}

/** Si un lado entra en una caja, aunque sus dos puntas queden fuera. */
function entra([ax, az]: Plano, [bx, bz]: Plano, [x0, x1, z0, z1]: Caja): boolean {
  let [desde, hasta] = [0, 1];
  for (const [de, va, minimo, maximo] of [
    [ax, bx - ax, x0, x1],
    [az, bz - az, z0, z1],
  ] as const) {
    if (va === 0) {
      if (de <= minimo || de >= maximo) return false;
      continue;
    }
    const [t0, t1] = [(minimo - de) / va, (maximo - de) / va];
    desde = Math.max(desde, Math.min(t0, t1));
    hasta = Math.min(hasta, Math.max(t0, t1));
  }
  return desde < hasta;
}

const tocaElBorde = (borde: readonly Plano[], caja: Caja): boolean =>
  borde.some((a, i) => entra(a, borde[(i + 1) % borde.length] ?? a, caja));

/** Si una caja cabe en una hoja: dentro del recorte, fuera de sus ventanas y sin llegar a ningún doblez. */
function cabeEnLaHoja({ contorno, huecos = [], pliegues = [] }: Hoja, grosor: number, caja: Caja): boolean {
  const esquinas = esquinasDeCaja(caja);
  if (!esquinas.every((p) => estaDentro(contorno, p))) return false;
  if ([contorno, ...huecos].some((borde) => tocaElBorde(borde, caja))) return false;
  return pliegues.every(({ de, a, ancho = 5 }) => {
    const mide = Math.hypot(a[0] - de[0], a[1] - de[1]) || 1;
    const lados = esquinas.map(
      ([x, z]) => ((x - de[0]) * (a[1] - de[1]) - (z - de[1]) * (a[0] - de[0])) / mide,
    );
    const franja = (grosor * ancho) / 2;
    return Math.min(...lados) >= franja || Math.max(...lados) <= -franja;
  });
}

function cabeEnSuCara(solido: Solido, caja: Caja): boolean {
  if (solido.forma === 'hoja') return cabeEnLaHoja(solido.hoja, solido.grosor ?? 0, caja);
  if (!('mide' in solido)) return false;
  const [w, , h] = solido.mide;
  return esquinasDeCaja(caja).every(([x, z]) =>
    solido.forma === 'caja'
      ? Math.abs(x) <= w / 2 && Math.abs(z) <= h / 2
      : Math.hypot((x / w) * 2, (z / h) * 2) <= 1,
  );
}

/** Lo que ocupa un sólido: los puntos de su contorno, y una bola que los encierra, para descartar los que están lejos. */
interface Bulto {
  readonly solido: Solido;
  readonly trozos: readonly (readonly V3[])[];
  readonly centro: V3;
  readonly radio: number;
}

const enMedio = (puntos: readonly V3[], eje: 0 | 1 | 2): number => {
  const suyos = puntos.map((p) => p[eje]);
  return (Math.min(...suyos) + Math.max(...suyos)) / 2;
};
const gruesoDe = (solido: Solido): number => (solido.forma === 'hilo' ? solido.radio : 0);

function bultosDe(solidos: readonly Solido[]): readonly Bulto[] {
  return esquinasDe(solidos, 0).map(({ solido, puntos }) => {
    const centro: V3 = [enMedio(puntos, 0), enMedio(puntos, 1), enMedio(puntos, 2)];
    return {
      solido,
      // Un hilo con arco pasa por encima de muchas cosas sin tocarlas: se mira tramo a tramo.
      trozos: solido.forma === 'hilo' ? puntos.slice(1).map((p, i) => [puntos[i] ?? p, p]) : [puntos],
      centro,
      radio: Math.max(...puntos.map((p) => largo(resta(p, centro)))) + gruesoDe(solido),
    };
  });
}

type Tapa = (caja: Caja) => boolean;
/** Lo que tapan de la cara de un letrero las piezas que tiene encima, medido desde el centro de su renglón. */
function encimaDe(letra: Letra, suyo: Solido, cerca: number, bultos: readonly Bulto[]): readonly Tapa[] {
  const { centro, derecha, abajo, normal, impreso } = letra;
  const [dx, dz] = [unidad(derecha), unidad(abajo)];
  return bultos.flatMap(({ solido, trozos, centro: suCentro, radio }) => {
    if (solido.id === suyo.id || largo(resta(suCentro, centro)) > radio + cerca) return [];
    const grueso = gruesoDe(solido);
    return trozos.flatMap((puntos): Tapa[] => {
      const locales = puntos.map((p) => {
        const d = resta(p, centro);
        return { x: punto(d, dx), y: punto(d, normal), z: punto(d, dz) };
      });
      const entre = (cual: 'x' | 'y' | 'z'): readonly [number, number] => {
        const suyos = locales.map((p) => p[cual]);
        return [Math.min(...suyos) - grueso, Math.max(...suyos) + grueso];
      };
      const [abajoDelTodo, arriba] = entre('y');
      if (arriba <= impreso.cuerpo * 0.02 || abajoDelTodo >= impreso.cuerpo * ENCIMA) return [];
      const [p0, p1] = locales;
      if (solido.forma === 'hilo' && PRUEBA.hilos && p0 !== undefined && p1 !== undefined) {
        const a: Plano = [p0.x, p0.z];
        const b: Plano = [p1.x, p1.z];
        return [(caja) => { const g = conAire(caja, grueso); return entra(a, b, g) || (a[0] > g[0] && a[0] < g[1] && a[1] > g[2] && a[1] < g[3]); }];
      }
      const suya: Caja = [...entre('x'), ...entre('z')];
      return [(caja) => seTocan(suya, caja)];
    });
  });
}

/** Lo más que se puede agrandar algo hasta `HASTA`, si a un tamaño cabe y a todos los menores también. */
function loMasQue(cabe: (veces: number) => boolean): number {
  if (cabe(HASTA)) return HASTA;
  let [si, no] = [1, HASTA];
  for (let i = 0; i < INTENTOS; i += 1) {
    const veces = (si + no) / 2;
    if (cabe(veces)) si = veces;
    else no = veces;
  }
  return Math.floor(si * 100) / 100;
}

export const POR_QUE: Map<string, Set<string>> = new Map();

/** Lo que puede crecer cada letrero de un sólido en un montaje. */
function enUnMontaje(solido: Solido, bultos: readonly Bulto[]): readonly number[] {
  const impresos = impresosDe(solido);
  const letras = cuerposDe(solido).flatMap(({ letras: suyas }) => suyas);
  const crecen = impresos.map((impreso, cual) => {
    if (!dice(impreso)) return HASTA;
    const aire = PRUEBA.aire * impreso.cuerpo;
    const deCuantoEs = ocupa(impreso, [0, 0], HASTA);
    const encima = letras
      .filter((letra) => letra.impreso === impreso)
      .flatMap((letra) => encimaDe(letra, solido, Math.hypot(deCuantoEs[1], deCuantoEs[3]), bultos))
      // Si ya lo tapa a su tamaño, ahí no se lee, y agrandarlo no cambia nada.
      .filter((tapa) => !tapa(ocupa(impreso, [0, 0], 1)));
    const otros = impresos.filter(
      (otro) => otro !== impreso && dice(otro) && !seTocan(ocupa(otro, otro.en, 1), ocupa(impreso, impreso.en, 1)),
    );
    const porque = (veces: number): string => {
      const suya = ocupa(impreso, impreso.en, veces);
      if (!cabeEnSuCara(solido, conAire(suya, aire))) return 'cara';
      if (otros.some((otro) => seTocan(suya, conAire(ocupa(otro, otro.en, veces), aire)))) return 'otro texto';
      if (PRUEBA.encima && encima.some((tapa) => tapa(ocupa(impreso, [0, 0], veces)))) return 'encima';
      return '';
    };
    const k = loMasQue((veces) => porque(veces) === '');
    if (k < HASTA) {
      const clave = `${solido.id} ${String(cual)}`;
      const ya = POR_QUE.get(clave) ?? new Set();
      ya.add(`${porque(Math.min(HASTA, k + 0.02))}`);
      POR_QUE.set(clave, ya);
    }
    return k;
  });
  // Los renglones de un letrero crecen todos lo mismo.
  const porGrupo = Map.groupBy(impresos.keys(), (i) => impresos[i]?.cuerpo.toFixed(4) ?? '');
  const delGrupo = new Map([...porGrupo.values()].flatMap((suyos) => {
    const menos = Math.min(...suyos.map((i) => crecen[i] ?? 1));
    return suyos.map((i) => [i, menos] as const);
  }));
  return impresos.map((_, i) => delGrupo.get(i) ?? 1);
}

/** Los letreros que no pueden crecer hasta el tope en alguno de estos montajes: el del papel y los de todos los pasos. */
export function sinSitioEn(montajes: Iterable<Montaje>): SinSitio {
  const peor = new Map<string, readonly number[]>();
  for (const montaje of new Set(montajes))
    for (const { solidos } of niveles(montaje)) {
      const conLetra = solidos.filter((uno) => impresosDe(uno).some(dice));
      if (conLetra.length === 0) continue;
      const bultos = bultosDe(solidos);
      for (const solido of conLetra) {
        const ya = peor.get(solido.id) ?? [];
        const ahora = enUnMontaje(solido, bultos);
        peor.set(
          solido.id,
          ahora.map((uno, i) => Math.min(uno, ya[i] ?? HASTA)),
        );
      }
    }
  return Object.fromEntries([...peor].filter(([, suyos]) => suyos.some((uno) => uno < HASTA)));
}
