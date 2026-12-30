/**
 * Qué letreros se leen desde cada sitio, y cuánto hay que acercarse para leerlos.
 *
 * Una lámina mide 270 píxeles de ancho en un teléfono pequeño y más de mil en un ordenador. El plano se calcula una vez,
 * al construir el libro, y lleva para cada parada dos cámaras: la que enseña lo de alrededor y la más cercana que hace
 * falta. Con el tamaño que tenga la lámina, el navegador se queda en la más abierta desde la que se lee.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import { cuerposDe } from '../grabado/cuerpos.ts';
import type { Punto } from '../grabado/geometria.ts';
import type { Anchuras } from '../grabado/grabar.ts';
import { LEGIBLE, TOPE } from '../grabado/letra.ts';
import { altoDeLosRenglones } from '../grabado/renglones.ts';
import { por, punto, resta, suma } from '../montaje/algebra.ts';
import { anchoDeLetra } from '../montaje/camara.ts';
import type { Impreso, Pose, Solido, V3 } from '../montaje/montaje.ts';
import type { Mirada } from './llamadas.ts';

export { LEGIBLE } from '../grabado/letra.ts';
/** Un letrero que ya se lee se quita por debajo de esto. Es lo mismo, sin que lo decida un redondeo. */
export const SE_QUITA = LEGIBLE * 0.99;

/**
 * Las anchuras de una estampa, en píxeles, a las que cambian los letreros que enseña. Lo mismo dice `estampa.css`: es él
 * quien los pone y los quita, y así no hace falta JavaScript.
 */
export const ESCALONES: readonly number[] = [
  240, 260, 285, 310, 340, 370, 405, 445, 485, 530, 580, 635, 695, 760, 835, 915, 1000, 1095, 1200, 1320,
  1450, 1600,
];

/** Con qué anchuras de una estampa de tantos puntos se ve una letra, por lo que mide y por lo que puede crecer. */
export function enQueAnchuras(papel: number): (alto: number, tope?: number) => Anchuras | null {
  const [primera = 0] = ESCALONES;
  return (alto, tope = 1) => {
    const entero = (LEGIBLE * papel) / alto;
    const falta = entero / tope;
    const desde = falta <= primera ? 0 : ESCALONES.find((escalon) => escalon >= falta);
    if (desde === undefined) return null;
    return { desde, entero, crece: Math.max(1, entero / Math.max(desde, primera)) };
  };
}

/**
 * Lo que mide el letrero más pequeño que enseña una estampa de esa anchura, en píxeles. Va de `LEGIBLE` a un poco más:
 * con el mismo número, el motor enseña los mismos.
 */
export const letraMinimaEn = (anchura: number): number =>
  (LEGIBLE * anchura) / (ESCALONES.findLast((escalon) => escalon <= anchura) ?? anchura);

/**
 * Lo que puede crecer cada letrero de una lámina sin salirse de su cara ni pisar nada: por el nombre de su sólido, un número
 * por texto. Los que no están pueden crecer hasta el tope. Lo calcula `crecer.ts` al construir el libro.
 */
export type Topes = Readonly<Record<string, readonly number[]>>;

/** Lo que puede crecer el texto número `cual` de un sólido. Si los de su lámina no se han calculado, nada. */
export const topeDe = (topes: Topes | undefined, solido: string, cual: number): number =>
  topes === undefined ? 1 : (topes[solido]?.[cual] ?? TOPE);

/** Los textos de un sólido, en el orden en el que se cuentan. */
export const impresosDe = (solido: Solido): readonly Impreso[] => [
  ...(solido.impresos ?? []),
  ...((solido.forma === 'hoja' ? solido.hoja.impresos : undefined) ?? []),
];

/** Un texto impreso en una pieza, en su sitio del montaje. */
export interface Letrero {
  readonly pieza: IdPieza | undefined;
  /** En qué sólido está, y cuál de los suyos es. */
  readonly solido: string;
  readonly cual: number;
  readonly texto: string;
  readonly letra: Impreso['letra'];
  readonly centro: V3;
  /** Del centro al borde derecho del texto, y al de abajo. */
  readonly derecha: V3;
  readonly abajo: V3;
  readonly normal: V3;
  /** Los centros de las esquinas de su grupo de renglones: se leen todos a la vez. */
  readonly extremos: readonly V3[];
}

/** Todo lo que hay escrito en unos sólidos, juntos o separados. */
export const letrerosDe = (
  solidos: readonly Solido[],
  como: 'juntas' | 'separadas' = 'juntas',
): readonly Letrero[] =>
  solidos.flatMap((solido) => {
    const suyos = impresosDe(solido);
    if (suyos.length === 0) return [];
    const { aparte, pieza, id } = solido;
    const puesto =
      como === 'juntas' || aparte === undefined ? solido : { ...solido, en: suma(solido.en, aparte) };
    return cuerposDe(puesto).flatMap(({ letras }) =>
      letras
        .filter(({ impreso }) => impreso.texto.trim() !== '')
        .map(({ impreso, centro, derecha, abajo, normal, extremos }) => ({
          pieza,
          solido: id,
          cual: suyos.indexOf(impreso),
          texto: impreso.texto,
          letra: impreso.letra,
          centro,
          derecha: por(derecha, anchoDeLetra(impreso.texto, 1) / 2),
          abajo: por(abajo, 0.5),
          normal,
          extremos,
        })),
    );
  });

/** Las cuatro esquinas de un texto. */
export const esquinasDelLetrero = ({ centro, derecha, abajo }: Letrero): readonly V3[] =>
  [1, -1].flatMap((x) => [1, -1].map((y) => suma(centro, suma(por(derecha, x), por(abajo, y)))));

/** Si está impreso en una cara que mira hacia quien lee. */
export const daLaCara = ({ centro, normal }: Letrero, { ojo }: Pick<Mirada, 'ojo'>): boolean =>
  punto(normal, resta(ojo, centro)) > 0;

/**
 * Lo que mide la letra de un texto tal como se ve: tumbada o de lado mide menos. Si es uno de varios renglones, lo que mide
 * el más pequeño, y así salen todos o ninguno.
 */
export function altoDeLetra(
  { extremos, derecha, abajo }: Letrero,
  { proyector }: Pick<Mirada, 'proyector'>,
): number {
  const ver = (p: V3): Punto | null => {
    const { x, y, fondo } = proyector(p);
    return fondo > 0 ? [x, y] : null;
  };
  return altoDeLosRenglones(ver, { extremos, derecha, medio: abajo });
}

/**
 * Los letreros de una pieza: los que lleva ella o, si no lleva ninguno, los de lo que tiene dentro. Lo de dentro que en
 * ese momento está en otra parte del dibujo no cuenta: por leerlo se perdería de vista la pieza.
 */
export function letrerosDePieza(
  letreros: readonly Letrero[],
  { pieza, puntos, deDentro }: SitioDePieza,
): readonly Letrero[] {
  const propios = letreros.filter((uno) => uno.pieza === pieza);
  if (propios.length > 0) return propios;
  const entre = (k: 0 | 2): readonly [number, number] => {
    const suyos = puntos.map((p) => p[k]);
    return [Math.min(...suyos), Math.max(...suyos)];
  };
  const [[x0, x1], [z0, z1]] = [entre(0), entre(2)];
  return letreros.filter(
    ({ pieza: de, centro: [x, , z] }) =>
      de !== undefined && deDentro.includes(de) && x >= x0 && x <= x1 && z >= z0 && z <= z1,
  );
}

/** Dónde está una pieza, por los puntos de su contorno, y qué piezas tiene dentro. */
export interface SitioDePieza {
  readonly pieza: IdPieza;
  readonly puntos: readonly V3[];
  readonly deDentro: readonly IdPieza[];
}

/** Lo que mide la letra más pequeña de unos letreros, de los que dan la cara. Sin ninguno, no hay nada que leer. */
export const laMasPequena = (letreros: readonly Letrero[], mirada: Mirada): number =>
  Math.min(...letreros.filter((uno) => daLaCara(uno, mirada)).map((uno) => altoDeLetra(uno, mirada)));

/** Hasta dónde hace falta acercarse. */
export interface Acercarse {
  readonly pose: Pose;
  /** Lo que mide la letra más pequeña desde la cámara abierta y desde esta, en puntos de la estampa. */
  readonly letra: readonly [lejos: number, cerca: number];
  /** Lo menos que se acerca si se acerca, de 0 a 1. Un poco solo no vale: el dibujo se cortaría en el aire. */
  readonly desde?: number;
}

const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * La cámara más abierta desde la que se lee una letra de `minimo` puntos. Lo que mide una letra va al revés que su
 * distancia al ojo, y la distancia cambia por igual en todo el camino.
 */
export function desdeDondeSeLee(abierta: Pose, acercarse: Acercarse | undefined, minimo: number): Pose {
  if (acercarse === undefined) return abierta;
  const {
    pose,
    letra: [lejos, cerca],
    desde = 0,
  } = acercarse;
  if (lejos >= minimo) return abierta;
  if (cerca <= minimo) return pose;
  const [a, b, m] = [lejos, cerca, minimo].map((letra) => 1 / Math.max(letra, 1e-6));
  if (a === undefined || b === undefined || m === undefined) return pose;
  const t = Math.min(1, Math.max(desde, (a - m) / (a - b)));
  return {
    mira: [
      mezcla(abierta.mira[0], pose.mira[0], t),
      mezcla(abierta.mira[1], pose.mira[1], t),
      mezcla(abierta.mira[2], pose.mira[2], t),
    ],
    distancia: mezcla(abierta.distancia, pose.distancia, t),
    grados: mezcla(abierta.grados, pose.grados, t),
    altura: mezcla(abierta.altura, pose.altura, t),
  };
}
