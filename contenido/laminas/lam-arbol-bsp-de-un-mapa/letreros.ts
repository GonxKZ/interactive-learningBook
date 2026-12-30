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
/** Lo que levantan los letreros de las paredes, que van tumbados, y lo que miden. */
export const LETRERO = 0.3;
export const LETRA: Punto = [1.4, 1.38];
/** El del ojo se apoya casi en la mesa y sube en cuesta, de cara a quien mira, porque tumbado y al fondo no se leería. */
export const AL_PIE = 0.06;
export const CUESTA = 35;
export const medidaDelRotulo = (texto: string): Punto => [texto.length * 0.62 + 0.45, 1.2];
/** Lo ancho que es el ojo. */
export const OJO = 1.25;
/** Lo inclinada que se mira la lámina, en grados. */
export const ALTURA = 54;
const enRadianes = (grados: number): number => (grados * Math.PI) / 180;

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
const LARGO_DE_LA_MIRADA = 1.2;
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

/** Lo que se corre hacia arriba en la vista algo que está un centímetro por encima de un letrero. */
const HACIA_ARRIBA = 1 / Math.tan(enRadianes(ALTURA)) / UNO;
/**
 * Eso es mirando de frente. Lo que está lejos se corre más y lo que está a un lado se va también hacia ese lado, así que al ir
 * de una parte a otra de la lámina, en un ordenador o en un teléfono, lo alto se mueve entre estas cuatro puntas.
 */
const SE_MUEVE: readonly Punto[] = [-0.3, 0.25].flatMap((dx) =>
  [0.8, 1.5].map((veces): Punto => [dx, veces * HACIA_ARRIBA]),
);
/** Donde se ve algo que está tan alto por encima de un letrero, puesto en el plano del letrero. */
const vista = ({ de, a, margen }: Raya, alto: number, d: Punto = [0, HACIA_ARRIBA]): Raya => {
  const sube = Math.max(0, alto);
  return { de: corrido(de, d, sube), a: corrido(a, d, sube), margen };
};
const seMueve = (raya: Raya, alto: number): readonly Raya[] => SE_MUEVE.map((d) => vista(raya, alto, d));

/** Lo que no se mueve de su sitio. */
interface Fijo {
  /** Lo que no tapa a un letrero que tenga delante, y se le puede apoyar encima. */
  readonly detras: readonly Raya[];
  /** Lo que tiene que verse entero, esté donde esté el letrero. */
  readonly encima: readonly Raya[];
}
/** Visto por un letrero que está a esa altura. De un rayo se cuenta el camino entero, para que la letra no salte mientras avanza. */
function fijo(estado: Estado, altura: number): Fijo {
  const { ojo, rayo, paredes, alfiler } = estado;
  const alBorde = (hacia: Punto): Punto => {
    const largo = Math.hypot(hacia[0] - ojo[0], hacia[1] - ojo[1]);
    const d: Punto = [(hacia[0] - ojo[0]) / largo, (hacia[1] - ojo[1]) / largo];
    return corrido(ojo, d, cabe(ojo, d));
  };
  // Una bola se ve igual de ancha desde cualquier sitio, y como el suelo se ve achatado, tapa más de lo que mide.
  const bola = OJO / 2 / UNO / Math.sin(enRadianes(ALTURA));
  return {
    detras: [
      ...mirada(estado).map((punta): Raya => ({ de: ojo, a: punta, margen: 0.05 + AIRE })),
      ...paredes.flatMap(({ de, a }) => [
        { de, a, margen: 0.15 + AIRE },
        // Una pared levantada tapa también lo que tiene justo detrás.
        ...[0.5, 1].map((parte) => vista({ de, a, margen: 0.15 }, parte * ALTA - altura)),
      ]),
    ],
    encima: [
      ...seMueve({ de: ojo, a: ojo, margen: bola + AIRE }, OJO / 2 - altura),
      ...(rayo === null
        ? []
        : seMueve({ de: ojo, a: alBorde(rayo.hacia), margen: 0.1 + AIRE }, POR_ENCIMA - altura)),
      ...(alfiler
        ? seMueve({ de: DONDE_SE_PARTE, a: DONDE_SE_PARTE, margen: 0.35 + AIRE }, ALFILER - altura)
        : []),
    ],
  };
}

/** El letrero del ojo, por el medio de su borde de abajo: lo que pisa en la mesa y lo que ocupa a la vista. */
interface EnCuesta {
  readonly pisa: Letrero;
  readonly seVe: Letrero;
}
function enCuesta([x, y]: Punto, [ancho, largo]: Punto): EnCuesta {
  const pisa = (largo * Math.cos(enRadianes(CUESTA))) / UNO;
  const seVe = pisa + largo * Math.sin(enRadianes(CUESTA)) * HACIA_ARRIBA;
  const hasta = (fondo: number): Letrero => ({ en: [x, y + fondo / 2], mide: [ancho / UNO, fondo] });
  return { pisa: hasta(pisa), seVe: hasta(seVe) };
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
    .flatMap((parte) => enPasos(0.9, 2.3, 0.1).map((lejos) => ({ parte, lejos })))
    .toSorted((uno, otro) => cuesta(uno) - cuesta(otro));
}
const PEGADA = sitiosA(1.1);
/** La letra que queda justo detrás de su pared se aleja un poco más, porque la pared la tapa al levantarse. */
const APARTADA = sitiosA(1.5);
const JUNTO_AL_OJO = enPasos(-3, 3, 0.1)
  .flatMap((dx) => enPasos(-2.6, 2.6, 0.05).map((dy): Punto => [dx, dy]))
  // Mejor debajo que encima, donde queda detrás del ojo, y mejor a la izquierda, que por la derecha pasa la recta de G.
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

/** El sitio de una letra: el punto de la pared del que sale su palito y el sitio en el que está. */
interface Sitio {
  readonly pie: Punto;
  readonly en: Punto;
}
export interface Letreros {
  /** El medio del borde de abajo del letrero del ojo, que es donde se apoya. */
  readonly rotulo: Punto;
  readonly letras: ReadonlyMap<Quien, Sitio>;
}

export const rotuloDe = ({ ojo }: Pick<Estado, 'ojo'>): string => ojo.map(String).join(', ');

const DE_LA_LETRA: Punto = [LETRA[0] / UNO, LETRA[1] / UNO];
const deLaLetra = ({ en }: Sitio): Letrero => ({ en, mide: DE_LA_LETRA });

/** Los sitios que tiene libres cada letra. */
type Libres = readonly (readonly [Quien, readonly Sitio[]])[];
/** Pone cada letra en el primero de sus sitios que no pisa a las que ya están. Si alguna se queda sin sitio, no vale. */
function reparto(sitios: Libres, elDelOjo: Letrero): ReadonlyMap<Quien, Sitio> | null {
  const puestos = [elDelOjo];
  const letras = new Map<Quien, Sitio>();
  for (const [quien, suyos] of sitios) {
    const sitio = suyos.find((uno) => !puestos.some((otro) => juntos(deLaLetra(uno), otro)));
    if (sitio === undefined) return null;
    puestos.push(deLaLetra(sitio));
    letras.set(quien, sitio);
  }
  return letras;
}

function buscarSitio(estado: Estado): Letreros {
  const libre = (letrero: Letrero, rayas: readonly Raya[]): boolean =>
    !rayas.some((raya) => pisa(raya, letrero));

  const porLasLetras = fijo(estado, LETRERO);
  const estorba = [...porLasLetras.detras, ...porLasLetras.encima];

  const paredes = conLetra(estado);
  // Escoge primero la que menos sitios tiene, que si no se queda sin ninguno.
  const sitios = QUIENES.flatMap((quien): Libres => {
    const suya = paredes.find(({ id }) => id === quien);
    if (suya === undefined) return [];
    const delante = haciaDelante(suya);
    const suyos = (delante[1] > 0.9 ? APARTADA : PEGADA)
      .map(({ parte, lejos }): Sitio => {
        const pie = puntoDe(suya, parte);
        return { pie, en: corrido(pie, delante, lejos) };
      })
      .filter((uno) => cabeEntero(deLaLetra(uno)) && libre(deLaLetra(uno), estorba));
    return [[quien, suyos]];
  }).toSorted(([, unos], [, otros]) => unos.length - otros.length);

  const { detras, encima } = fijo(estado, AL_PIE);
  const mide = medidaDelRotulo(rotuloDe(estado));
  const mitad = enCuesta([0, 0], mide).seVe.mide[1] / 2;
  for (const [dx, dy] of JUNTO_AL_OJO) {
    const rotulo: Punto = [estado.ojo[0] + dx, estado.ojo[1] + dy - mitad];
    const { pisa: suelo, seVe } = enCuesta(rotulo, mide);
    // Puede apoyarse en la cara de una pared, que no dice nada, y por eso con ellas solo cuenta lo que pisa.
    if (!cabeEntero(seVe) || !libre(seVe, encima) || !libre(suelo, detras)) continue;
    const letras = reparto(sitios, seVe);
    if (letras !== null) return { rotulo, letras };
  }
  throw new RangeError(`Con el ojo en ${rotuloDe(estado)} no caben todos los letreros`);
}

const YA_BUSCADOS = new Map<string, Letreros>();
/** Muchos pasos tienen el mismo mapa, y buscar sitio lleva su tiempo: se busca una vez. */
export function letrerosDe(estado: Estado): Letreros {
  const { ojo, hacia, rayo, paredes, partidas, alfiler } = estado;
  const mapa = JSON.stringify([ojo, hacia, rayo?.hacia, paredes, partidas, alfiler]);
  const antes = YA_BUSCADOS.get(mapa);
  if (antes !== undefined) return antes;
  const letreros = buscarSitio(estado);
  YA_BUSCADOS.set(mapa, letreros);
  return letreros;
}
