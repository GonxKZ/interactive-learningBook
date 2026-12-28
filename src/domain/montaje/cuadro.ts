/** Lo que se levanta de la mesa y se echa hacia atrás para mirar a quien lee: carteles, pizarras y cuadros. */
import { caja, medidaDe, tarjeta } from './formas.ts';
import type { Mas, Tarjeta } from './formas.ts';
import type { Impreso, Material, Solido, V3 } from './montaje.ts';

export interface Cuadro {
  /** El centro de su cara de atrás. */
  readonly en: V3;
  readonly ancho: number;
  readonly alto: number;
  /** Lo que se levanta: con 0 está tumbado en la mesa, y con 90, de pie. */
  readonly grados: number;
}

const enRadianes = (grados: number): number => (grados * Math.PI) / 180;

/**
 * Un punto de un cuadro. Se cuenta desde su centro hacia la derecha y hacia abajo, y `sale` es lo que se separa de su
 * cara de atrás.
 */
export function enElCuadro(
  { en: [x, y, z], grados }: Pick<Cuadro, 'en' | 'grados'>,
  derecha: number,
  abajo: number,
  sale = 0,
): V3 {
  const giro = enRadianes(grados);
  return [
    x + derecha,
    y + sale * Math.cos(giro) - abajo * Math.sin(giro),
    z + sale * Math.sin(giro) + abajo * Math.cos(giro),
  ];
}

/** Un cuadro que se apoya por su borde de abajo. `en` es el centro de ese borde. */
export const apoyado = (en: V3, { ancho, alto, grados }: Omit<Cuadro, 'en'>): Cuadro => ({
  en: enElCuadro({ en, grados }, 0, -alto / 2),
  ancho,
  alto,
  grados,
});

/** El propio cuadro, como una plancha. */
export const plancha = (
  id: string,
  pieza: string | null,
  { en, ancho, alto, grados }: Cuadro,
  grosor: number,
  material: Material,
  mas: Mas = {},
): Solido => caja(id, pieza, en, [ancho, grosor, alto], material, { giro: [grados, 0, 0], ...mas });

/** Una tarjeta que mira a quien lee. `en` es el centro de su borde de abajo. */
export function cartel(
  id: string,
  pieza: string | null,
  en: V3,
  { grados = 32, ...que }: Tarjeta & { readonly grados?: number },
  mas: Mas = {},
): Solido {
  const [ancho, alto] = medidaDe(que);
  const { en: suyo } = apoyado(en, { ancho, alto, grados });
  return tarjeta(id, pieza, suyo, { grosor: 0.2, ...que }, { tono: 0.3, giro: [grados, 0, 0], ...mas });
}

/** Un punto de una hoja: hacia la derecha y hacia quien mira, o hacia abajo si está de pie. */
export type Punto = readonly [derecha: number, abajo: number];

/** El mismo contorno en el sentido de las agujas del reloj, que es como lo pide una `hoja`. */
export function alDerecho(contorno: readonly Punto[]): readonly Punto[] {
  const vuelta = contorno.reduce((suma, [x, y], i) => {
    const [otraX, otraY] = contorno[(i + 1) % contorno.length] ?? [x, y];
    return suma + x * otraY - otraX * y;
  }, 0);
  return vuelta >= 0 ? contorno : contorno.toReversed();
}

export interface Recorte {
  /** En las unidades del cuadro y desde su centro. */
  readonly contorno: readonly Punto[];
  readonly material: Material;
  readonly tono?: number;
  /** Desde dónde se pega, contado desde la cara de atrás, y lo que abulta. */
  readonly sale: number;
  readonly grosor: number;
  readonly impresos?: readonly Impreso[];
}

/** Un papel recortado y pegado en un cuadro. */
export const recorte = (
  id: string,
  pieza: string | null,
  cuadro: Cuadro,
  { contorno, material, tono = 0, sale, grosor, impresos = [] }: Recorte,
  mas: Omit<Mas, 'impresos' | 'tono' | 'giro'> = {},
): Solido => ({
  id,
  ...(pieza !== null && { pieza }),
  forma: 'hoja',
  en: enElCuadro(cuadro, 0, 0, sale),
  giro: [cuadro.grados, 0, 0],
  material,
  tono,
  grosor,
  hoja: { contorno: alDerecho(contorno), impresos },
  ...mas,
});
