/**
 * Dos aros enlazados, dibujados en muy pocos píxeles con las cuentas del programa del capítulo
 * (`ejemplos/luz-y-materiales/visibilidad`). Es la misma malla puesta en dos sitios: una copia es de oro y la otra, de
 * plástico a cuadros. De cada píxel se apunta todo lo que hace falta para darle luz, y también el número con el que se
 * puede volver a calcular.
 */
import { punto, resta, suma, unidad } from '#dominio/montaje/algebra.ts';
import type { V3 } from '#dominio/montaje/montaje.ts';
import { brillo as espejea } from '../lam-reflexion-en-una-superficie/luz.ts';

export const ANCHO = 28;
export const ALTO = 20;
/** Lo que abre el objetivo: con esto, los dos aros llenan la imagen. */
const AUMENTO = 57;
const LEJOS = 5;

/** Los trozos del aro a lo largo y alrededor del tubo. En el programa son 128 y 64. */
export const VUELTA = 12;
export const TUBO = 6;
const RADIO = 0.6;
/** El tubo es más fino que el del programa (0,25): con tan pocos píxeles, así se ven los agujeros. */
const GROSOR = 0.17;

/** 12 bits para la copia y 20 para el triángulo. Con `<<`, a partir de la copia 2048 saldría un número negativo. */
export const junta = (copia: number, triangulo: number): number => copia * 2 ** 20 + triangulo;
export const separa = (id: number): readonly [copia: number, triangulo: number] => [
  Math.floor(id / 2 ** 20),
  id % 2 ** 20,
];

/** Dónde se pone cada copia: a los lados del centro, y cuánto se tumba. Los dos planos forman un ángulo recto. */
const COPIAS: readonly { readonly x: number; readonly y: number; readonly giro: number }[] = [
  { x: -0.3, y: 0, giro: -0.62 },
  { x: 0.3, y: 0, giro: -0.62 + Math.PI / 2 },
];

/** Los tres vértices de un triángulo, sin dar todavía la vuelta al aro: así se sabe también su sitio en la textura. */
function esquinasDe(triangulo: number): readonly (readonly [vuelta: number, tubo: number])[] {
  const [i, j] = [Math.floor(triangulo / 2 / TUBO), Math.floor(triangulo / 2) % TUBO];
  return triangulo % 2 === 0
    ? [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
      ]
    : [
        [i, j],
        [i + 1, j + 1],
        [i, j + 1],
      ];
}
const TRIANGULOS = 2 * VUELTA * TUBO;
/** Sus tres números en la lista de vértices. */
export const verticesDe = (triangulo: number): readonly number[] =>
  esquinasDe(triangulo).map(([u, v]) => (u % VUELTA) * TUBO + (v % TUBO));

/** Un punto de la malla y hacia dónde mira ahí la superficie, antes de colocarla. */
export function enLaMalla(vuelta: number, tubo: number): { readonly sitio: V3; readonly normal: V3 } {
  const [u, v] = [(2 * Math.PI * vuelta) / VUELTA, (2 * Math.PI * tubo) / TUBO];
  const r = RADIO + GROSOR * Math.cos(v);
  return {
    sitio: [r * Math.cos(u), r * Math.sin(u), GROSOR * Math.sin(v)],
    normal: [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)],
  };
}

interface Vertice {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly posicion: V3;
  readonly normal: V3;
  readonly textura: V3;
}
/** El sombreador de vértices: coloca uno en la pantalla y delante de la cámara. */
function coloca(copia: number, [vuelta, tubo]: readonly [number, number]): Vertice {
  const { x, y, giro } = COPIAS[copia] ?? { x: 0, y: 0, giro: 0 };
  const { sitio, normal } = enLaMalla(vuelta, tubo);
  const [s, c] = [Math.sin(giro), Math.cos(giro)];
  const girado = ([a, b, d]: V3): V3 => [a, b * c - d * s, b * s + d * c];
  const posicion = suma([x, y, 0], girado(sitio));
  const w = LEJOS - posicion[2];
  return {
    x: ANCHO / 2 + (AUMENTO * posicion[0]) / w,
    // En la imagen se cuenta de arriba abajo.
    y: ALTO / 2 - (AUMENTO * posicion[1]) / w,
    w,
    posicion,
    normal: girado(normal),
    textura: [vuelta, tubo, 0],
  };
}

type Triangulo = readonly [Vertice, Vertice, Vertice];
/** Con el número se vuelve a por los tres vértices y se colocan otra vez. */
function trae(id: number): Triangulo {
  const [copia, triangulo] = separa(id);
  const [a, b, c] = esquinasDe(triangulo).map((esquina) => coloca(copia, esquina));
  if (a === undefined || b === undefined || c === undefined)
    throw new Error('Un triángulo tiene tres vértices');
  // La imagen está boca abajo respecto al programa, y con dos cambiados el triángulo sigue dando la cara.
  return [a, c, b];
}

const arista = (a: Vertice, b: Vertice, x: number, y: number): number =>
  (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
/** Los tres pesos de un punto, con la perspectiva. Si cae fuera, ninguno. */
function pesosDe([a, b, c]: Triangulo, x: number, y: number): V3 | null {
  const lados = [arista(b, c, x, y), arista(c, a, x, y), arista(a, b, x, y)] as const;
  if (lados.some((lado) => lado <= 0)) return null;
  const partidos: V3 = [lados[0] / a.w, lados[1] / b.w, lados[2] / c.w];
  const total = partidos[0] + partidos[1] + partidos[2];
  return [partidos[0] / total, partidos[1] / total, partidos[2] / total];
}
const mezcla = ([a, b, c]: Triangulo, [pa, pb, pc]: V3, que: 'posicion' | 'normal' | 'textura'): V3 => [
  pa * a[que][0] + pb * b[que][0] + pc * c[que][0],
  pa * a[que][1] + pb * b[que][1] + pc * c[que][1],
  pa * a[que][2] + pb * b[que][2] + pc * c[que][2],
];

export interface Muestra {
  readonly id: number;
  readonly posicion: V3;
  readonly normal: V3;
  readonly mate: V3;
  readonly brillo: V3;
  readonly rugosidad: number;
}
/** Un cuadro de la textura abarca dos trozos del aro a lo largo y medio tubo. */
export const esClaro = (vuelta: number, tubo: number): boolean =>
  (Math.floor(vuelta / 2) + Math.floor((2 * tubo) / TUBO)) % 2 === 0;
const CLARO: V3 = [0.9, 0.86, 0.78];
const VERDE: V3 = [0.1, 0.42, 0.24];
/** El oro no tiene parte mate, y su brillo es de color. El del plástico es blanco y mucho más flojo. */
const materialDe = (copia: number, textura: V3): Pick<Muestra, 'mate' | 'brillo' | 'rugosidad'> =>
  copia === 0
    ? { mate: [0, 0, 0], brillo: [1, 0.71, 0.29], rugosidad: 0.45 }
    : { mate: esClaro(textura[0], textura[1]) ? CLARO : VERDE, brillo: [0.04, 0.04, 0.04], rugosidad: 0.35 };

const enElCentro = (columna: number): number => columna + 0.5;
/** Lo que hace el búfer de visibilidad: de un número y un sitio en la pantalla, todo lo demás. */
export function desdeSuNumero(id: number, columna: number, fila: number): Omit<Muestra, 'id'> {
  const triangulo = trae(id);
  const pesos = pesosDe(triangulo, enElCentro(columna), enElCentro(fila));
  if (pesos === null) throw new RangeError(`El triángulo ${String(id)} no pasa por ese píxel`);
  return {
    posicion: mezcla(triangulo, pesos, 'posicion'),
    normal: unidad(mezcla(triangulo, pesos, 'normal')),
    ...materialDe(separa(id)[0], mezcla(triangulo, pesos, 'textura')),
  };
}
/** Los tres pesos de un píxel en el triángulo que se ve en él. */
export const pesosEn = (id: number, columna: number, fila: number): V3 =>
  pesosDe(trae(id), enElCentro(columna), enElCentro(fila)) ?? [0, 0, 0];

/** Dónde caen sus tres vértices, en píxeles, para dibujar el triángulo aparte. */
export const enLaPantalla = (id: number): readonly (readonly [x: number, y: number])[] =>
  trae(id).map(({ x, y }) => [x, y]);

/** Lo que queda delante en cada píxel, por filas. Se guarda al dibujar, como en el G-búfer. */
export const MUESTRAS: readonly (Muestra | null)[] = (() => {
  const cerca = new Float64Array(ANCHO * ALTO).fill(Infinity);
  const vistas = Array.from({ length: ANCHO * ALTO }, (): Muestra | null => null);
  for (const copia of COPIAS.keys())
    for (let numero = 0; numero < TRIANGULOS; numero += 1) {
      const id = junta(copia, numero);
      const triangulo = trae(id);
      for (let donde = 0; donde < vistas.length; donde += 1) {
        const [columna, fila] = [donde % ANCHO, Math.floor(donde / ANCHO)];
        const pesos = pesosDe(triangulo, enElCentro(columna), enElCentro(fila));
        if (pesos === null) continue;
        const posicion = mezcla(triangulo, pesos, 'posicion');
        const lejos = LEJOS - posicion[2];
        if (lejos >= (cerca[donde] ?? 0)) continue;
        cerca[donde] = lejos;
        vistas[donde] = {
          id,
          posicion,
          normal: unidad(mezcla(triangulo, pesos, 'normal')),
          ...materialDe(copia, mezcla(triangulo, pesos, 'textura')),
        };
      }
    }
  return vistas;
})();
export function muestraEn(columna: number, fila: number): Muestra {
  const muestra = MUESTRAS[fila * ANCHO + columna];
  if (muestra === null || muestra === undefined)
    throw new RangeError(`No hay nada en ${String(columna)}, ${String(fila)}`);
  return muestra;
}

/** El que se sigue por todas las imágenes. */
export const PIXEL = { x: 15, y: 6 } as const;

const LAMPARA: V3 = [-1.1, 1.7, 2.7];
const POTENCIA = 110;
const OJOS: V3 = [0, 0, LEJOS];
/**
 * La luz de una muestra, sumando lo que se sabe de ella en este orden: con el sitio, cuánta llega; con la normal, lo de
 * frente que da; con el color, la que devuelve la parte mate; y por último, el brillo.
 */
export function luzDe(
  { posicion, normal, mate, brillo, rugosidad }: Omit<Muestra, 'id'>,
  cuantas: number,
): V3 {
  const hasta = resta(LAMPARA, posicion);
  const llega = POTENCIA / (4 * Math.PI * punto(hasta, hasta));
  if (cuantas < 2) return [llega, llega, llega];
  const l = unidad(hasta);
  const deFrente = Math.max(0, punto(normal, l));
  const recibe = llega * deFrente;
  if (cuantas < 3) return [recibe, recibe, recibe];
  const v = unidad(resta(OJOS, posicion));
  const canal = (eje: 0 | 1 | 2): number =>
    recibe * (mate[eje] + (cuantas < 4 ? 0 : Math.PI * espejea(normal, l, v, rugosidad, brillo[eje])));
  return [canal(0), canal(1), canal(2)];
}

/** Lo que ocupa cada cosa en una muestra, número a número. */
export const BYTES = {
  posicion: [2, 2, 2, 2],
  normal: [2, 2],
  mate: [1, 1, 1, 1],
  brillo: [1, 1, 1, 1],
  quien: [4],
} as const satisfies Readonly<Record<string, readonly number[]>>;
