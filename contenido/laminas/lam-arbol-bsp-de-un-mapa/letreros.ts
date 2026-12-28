/**
 * Dónde va cada letrero del mapa. La letra de una pared se pone delante de ella y el letrero del ojo, a su lado, pero ahí
 * pueden caer también las rayas de la mirada, un rayo, otra pared u otro letrero. Aquí se busca para cada uno el sitio más
 * cercano en el que se lee.
 *
 * Todo va en las unidades del mapa. Como la lámina se mira inclinada, lo que está más alto que los letreros se ve corrido, y
 * se cuenta ya corrido.
 */
import { ABARCA, BORDES, letraDe, PAREDES, QUIENES } from './casos.ts';
import type { Estado, Pared, Punto, Quien } from './casos.ts';

/** Lo que mide en la mesa una unidad del mapa, en centímetros. También van en centímetros las medidas que siguen. */
export const UNO = 1.4;
/** Lo que levanta una pared que ha salido. */
export const ALTA = 1.25;
/** Lo que pasa por encima de las paredes: el rayo y sus golpes, y la cabeza del alfiler. */
export const POR_ENCIMA = ALTA + 0.12;
export const ALFILER = ALTA + 0.65;
/** El punto en el que la recta de B parte a E, que es donde se clava. */
export const DONDE_SE_PARTE: Punto = [11, 6];
/** Lo que levantan los letreros, y lo que miden. */
export const LETRERO = 0.3;
export const LETRA: Punto = [1.3, 1.25];
export const medidaDelRotulo = (texto: string): Punto => [texto.length * 0.59 + 0.35, 1.3];
/** Lo ancho que es el ojo. */
export const OJO = 1.35;
/** Lo inclinada que se mira la lámina, en grados. */
export const ALTURA = 54;

export const corrido = ([x, y]: Punto, [dx, dy]: Punto, cuanto: number): Punto => [
  x + dx * cuanto,
  y + dy * cuanto,
];
export const puntoDe = ({ de, a }: Pick<Pared, 'de' | 'a'>, parte: number): Punto => [
  de[0] + parte * (a[0] - de[0]),
  de[1] + parte * (a[1] - de[1]),
];
/** Un paso hacia delante de la pared, que es la izquierda de quien va de su primer punto al segundo. */
export function haciaDelante({ de, a }: Pick<Pared, 'de' | 'a'>): Punto {
  const [dx, dy] = [a[0] - de[0], a[1] - de[1]];
  const largo = Math.hypot(dx, dy);
  return [-dy / largo, dx / largo];
}
export const rumbo = (grados: number): Punto => [
  Math.cos((grados * Math.PI) / 180),
  Math.sin((grados * Math.PI) / 180),
];
/** Cuánto se puede andar desde un punto sin salirse del mapa. */
export const cabe = ([x, y]: Punto, [dx, dy]: Punto): number =>
  Math.min(
    dx > 0 ? (BORDES.derecha - x) / dx : dx < 0 ? (BORDES.izquierda - x) / dx : Infinity,
    dy > 0 ? (BORDES.arriba - y) / dy : dy < 0 ? (BORDES.abajo - y) / dy : Infinity,
  );

/** Hasta dónde llegan las dos rayas entre las que cae la imagen: la de la izquierda y la de la derecha. */
const LARGO_DE_LA_MIRADA = 1.4;
export const mirada = ({ ojo, hacia }: Pick<Estado, 'ojo' | 'hacia'>): readonly [Punto, Punto] => {
  const punta = (grados: number): Punto => {
    const d = rumbo(grados);
    return corrido(ojo, d, Math.min(LARGO_DE_LA_MIRADA, cabe(ojo, d)));
  };
  return [punta(hacia + ABARCA / 2), punta(hacia - ABARCA / 2)];
};

/** Algo que va de un punto a otro, y lo lejos que tiene que quedarle un letrero como poco. */
interface Raya {
  readonly de: Punto;
  readonly a: Punto;
  readonly margen: number;
}
interface Letrero {
  readonly en: Punto;
  readonly mide: Punto;
}
/** El aire que queda alrededor de un letrero. */
const AIRE = 0.05;

/** Si una raya pasa por encima de un letrero: si queda algo de ella al recortarla por sus cuatro lados. */
function cruza({ de, a }: Raya, { en, mide }: Letrero): boolean {
  let [desde, hasta] = [0, 1];
  for (const eje of [0, 1] as const) {
    const [sale, anda] = [de[eje] - en[eje], a[eje] - de[eje]];
    if (Math.abs(anda) < 1e-9) {
      if (Math.abs(sale) > mide[eje] / 2) return false;
      continue;
    }
    const [uno, otro] = [(-mide[eje] / 2 - sale) / anda, (mide[eje] / 2 - sale) / anda];
    desde = Math.max(desde, Math.min(uno, otro));
    hasta = Math.min(hasta, Math.max(uno, otro));
  }
  return desde <= hasta;
}
/** Lo que hay de un punto a una raya. */
function hastaLaRaya([x, y]: Punto, { de, a }: Raya): number {
  const [dx, dy] = [a[0] - de[0], a[1] - de[1]];
  const cuadrado = dx * dx + dy * dy;
  const t = cuadrado === 0 ? 0 : Math.min(1, Math.max(0, ((x - de[0]) * dx + (y - de[1]) * dy) / cuadrado));
  return Math.hypot(x - de[0] - t * dx, y - de[1] - t * dy);
}
const hastaElLetrero = ([x, y]: Punto, { en, mide }: Letrero): number =>
  Math.hypot(Math.max(0, Math.abs(x - en[0]) - mide[0] / 2), Math.max(0, Math.abs(y - en[1]) - mide[1] / 2));
/** Si no se cruzan, lo más cerca que están es de una esquina del letrero a la raya o de una punta de la raya al letrero. */
function pisa(raya: Raya, letrero: Letrero): boolean {
  const { en, mide } = letrero;
  // Casi todas están lejos, y para verlo no hace falta medir.
  const lejos = ([0, 1] as const).some((eje) => {
    const alcanza = mide[eje] / 2 + raya.margen;
    return (
      Math.min(raya.de[eje], raya.a[eje]) - en[eje] > alcanza ||
      en[eje] - Math.max(raya.de[eje], raya.a[eje]) > alcanza
    );
  });
  if (lejos) return false;
  if (cruza(raya, letrero)) return true;
  const esquinas = [-0.5, 0.5].flatMap((i) =>
    [-0.5, 0.5].map((j): Punto => [en[0] + i * mide[0], en[1] + j * mide[1]]),
  );
  return (
    [raya.de, raya.a].some((punta) => hastaElLetrero(punta, letrero) < raya.margen) ||
    esquinas.some((esquina) => hastaLaRaya(esquina, raya) < raya.margen)
  );
}
const juntos = (uno: Letrero, otro: Letrero): boolean =>
  ([0, 1] as const).every(
    (eje) => Math.abs(uno.en[eje] - otro.en[eje]) < (uno.mide[eje] + otro.mide[eje]) / 2 + AIRE,
  );
const cabeEntero = ({ en, mide }: Letrero): boolean =>
  en[0] - mide[0] / 2 >= BORDES.izquierda &&
  en[0] + mide[0] / 2 <= BORDES.derecha &&
  en[1] - mide[1] / 2 >= BORDES.abajo &&
  en[1] + mide[1] / 2 <= BORDES.arriba;

/**
 * Lo que se corre en la vista algo que está un centímetro por encima de los letreros: hacia arriba si se mira el mapa, y
 * también a la izquierda si se mira el árbol, que lo deja a un lado.
 */
const HACIA_ARRIBA = 1 / Math.tan((ALTURA * Math.PI) / 180) / UNO;
const SE_CORRE: readonly Punto[] = [
  [0, HACIA_ARRIBA],
  [-0.39, HACIA_ARRIBA],
];
/** Donde se ve algo que está a esa altura, puesto en el plano de los letreros. */
function vista({ de, a, margen }: Raya, altura: number): readonly Raya[] {
  const sube = Math.max(0, altura - LETRERO);
  return SE_CORRE.map((d) => ({ de: corrido(de, d, sube), a: corrido(a, d, sube), margen }));
}

/** Todo lo que no se mueve de su sitio. De un rayo se cuenta el camino entero, para que la letra no salte mientras avanza. */
function fijo(estado: Estado): readonly Raya[] {
  const { ojo, rayo, paredes, alfiler } = estado;
  const alBorde = (hacia: Punto): Punto => {
    const largo = Math.hypot(hacia[0] - ojo[0], hacia[1] - ojo[1]);
    const d: Punto = [(hacia[0] - ojo[0]) / largo, (hacia[1] - ojo[1]) / largo];
    return corrido(ojo, d, cabe(ojo, d));
  };
  return [
    ...vista({ de: ojo, a: ojo, margen: OJO / 2 / UNO + AIRE }, OJO / 2),
    ...mirada(estado).map((punta): Raya => ({ de: ojo, a: punta, margen: 0.05 + AIRE })),
    ...(rayo === null ? [] : vista({ de: ojo, a: alBorde(rayo.hacia), margen: 0.2 + AIRE }, POR_ENCIMA)),
    ...(alfiler ? vista({ de: DONDE_SE_PARTE, a: DONDE_SE_PARTE, margen: 0.35 + AIRE }, ALFILER) : []),
    ...paredes.flatMap(({ de, a }) => [
      { de, a, margen: 0.15 + AIRE },
      // Una pared levantada tapa también lo que tiene justo detrás.
      ...[0.5, 1].flatMap((parte) => vista({ de, a, margen: 0.15 }, parte * ALTA)),
    ]),
  ];
}

const enPasos = (de: number, a: number, paso: number): readonly number[] =>
  Array.from({ length: Math.round((a - de) / paso) + 1 }, (_, i) => de + i * paso);
interface Candidato {
  /** En qué punto de la pared, de 0 a 1, y a qué distancia de ella. */
  readonly parte: number;
  readonly lejos: number;
}
/** Los sitios que se prueban, del que más conviene al que menos: enfrente de la mitad de la pared y a esa distancia. */
function sitiosA(distancia: number): readonly Candidato[] {
  const cuesta = ({ parte, lejos }: Candidato): number => Math.abs(parte - 0.5) + Math.abs(lejos - distancia);
  return enPasos(0, 1, 0.05)
    .flatMap((parte) => enPasos(1, 2.3, 0.1).map((lejos) => ({ parte, lejos })))
    .toSorted((uno, otro) => cuesta(uno) - cuesta(otro));
}
const PEGADA = sitiosA(1.1);
/** La letra que queda justo detrás de su pared se aleja un poco más, porque la pared la tapa al levantarse. */
const APARTADA = sitiosA(1.5);
const JUNTO_AL_OJO = enPasos(-2.4, 2.4, 0.1)
  .flatMap((dx) => enPasos(-2, 2, 0.1).map((dy): Punto => [dx, dy]))
  // Mejor debajo que encima, donde lo taparía el ojo, y mejor a la izquierda, que por la derecha pasa la recta de G.
  .toSorted((uno, otro) => delOjo(uno) - delOjo(otro));
function delOjo([dx, dy]: Punto): number {
  return Math.hypot(0.6 * dx, dy) + (dy > 0 ? 0.3 : 0) + (dx > 0 ? 0.1 : 0);
}

/** Mientras una pared no se parte, sus dos trozos son una sola y llevan una letra entre los dos. */
const conLetra = ({ paredes, partidas }: Estado): readonly Pared[] =>
  paredes.flatMap((pared): readonly Pared[] => {
    const letra = letraDe(pared.id);
    const enDos = paredes.some(({ id }) => id !== letra && letraDe(id) === letra);
    if (!enDos || partidas.includes(letra)) return [pared];
    return pared.id === letra ? PAREDES.filter(({ id }) => id === letra) : [];
  });

export interface Letreros {
  readonly rotulo: Punto;
  /** De cada letra, el punto de la pared del que sale su palito y el sitio en el que está. */
  readonly letras: ReadonlyMap<Quien, { readonly pie: Punto; readonly en: Punto }>;
}

export const rotuloDe = ({ ojo }: Pick<Estado, 'ojo'>): string => ojo.map(String).join(', ');

export function letrerosDe(estado: Estado): Letreros {
  const rayas = fijo(estado);
  const puestos: Letrero[] = [];
  const vale = (letrero: Letrero): boolean =>
    cabeEntero(letrero) &&
    !rayas.some((raya) => pisa(raya, letrero)) &&
    !puestos.some((otro) => juntos(letrero, otro));
  const enUnidades = ([ancho, fondo]: Punto): Punto => [ancho / UNO, fondo / UNO];

  const delRotulo = enUnidades(medidaDelRotulo(rotuloDe(estado)));
  const alLado = JUNTO_AL_OJO.map((d) => corrido(estado.ojo, d, 1));
  const rotulo = alLado.find((en) => vale({ en, mide: delRotulo })) ?? estado.ojo;
  puestos.push({ en: rotulo, mide: delRotulo });

  const deLaLetra = enUnidades(LETRA);
  const paredes = conLetra(estado);
  const letras = new Map<Quien, { pie: Punto; en: Punto }>();
  for (const quien of QUIENES) {
    const suya = paredes.find(({ id }) => id === quien);
    if (suya === undefined) continue;
    const delante = haciaDelante(suya);
    const letraEn = ({ parte, lejos }: Candidato): Letrero => ({
      en: corrido(puntoDe(suya, parte), delante, lejos),
      mide: deLaLetra,
    });
    const sitios = delante[1] > 0.9 ? APARTADA : PEGADA;
    const sitio = sitios.find((uno) => vale(letraEn(uno))) ?? { parte: 0.5, lejos: 1.1 };
    const letrero = letraEn(sitio);
    puestos.push(letrero);
    letras.set(quien, { pie: puntoDe(suya, sitio.parte), en: letrero.en });
  }
  return { rotulo, letras };
}
