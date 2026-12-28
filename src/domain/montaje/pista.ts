/** Un cable tendido sobre la mesa, con sus esquinas y su punta: de quien escribe a quien lee, o de un dato al que señala. */
import { alDerecho } from './cuadro.ts';
import type { Mas } from './formas.ts';
import type { Material, Solido } from './montaje.ts';

export interface Pista {
  /** Por dónde pasa, esquina a esquina: x, z, x, z… La punta cae justo en la última. */
  readonly camino: readonly number[];
  /** La altura de lo que tiene debajo. */
  readonly alto?: number;
  readonly radio?: number;
  readonly material?: Material;
}

export function pista(
  id: string,
  pieza: string | null,
  { camino, alto = 0, radio = 0.075, material = 'oro' }: Pista,
  mas: Omit<Mas, 'impresos' | 'giro'> = {},
): readonly Solido[] {
  const esquinas = camino.flatMap((x, i) => (i % 2 === 0 ? [[x, camino[i + 1] ?? 0] as const] : []));
  const [penultima, ultima] = esquinas.slice(-2);
  if (penultima === undefined || ultima === undefined) return [];
  const largo = Math.hypot(ultima[0] - penultima[0], ultima[1] - penultima[1]);
  const [dx, dz] = [(ultima[0] - penultima[0]) / largo, (ultima[1] - penultima[1]) / largo];
  // La punta no puede ser más larga que el último tramo.
  const punta = Math.min(largo, 8 * radio);
  const abre = punta * 0.44;
  const comun = { ...(pieza !== null && { pieza }), material, ...mas };
  return [
    ...esquinas.slice(1).map((hasta, i): Solido => {
      const de = esquinas[i] ?? hasta;
      const [x, z] = i === esquinas.length - 2 ? [hasta[0] - dx * punta, hasta[1] - dz * punta] : hasta;
      return {
        id: `${id}/${String(i)}`,
        forma: 'hilo',
        en: [de[0], alto + radio, de[1]],
        hasta: [x, alto + radio, z],
        radio,
        ...comun,
      };
    }),
    {
      id: `${id}/punta`,
      forma: 'hoja',
      en: [ultima[0], alto, ultima[1]],
      grosor: 2 * radio,
      hoja: {
        contorno: alDerecho([
          [0, 0],
          [-dx * punta - dz * abre, -dz * punta + dx * abre],
          [-dx * punta + dz * abre, -dz * punta - dx * abre],
        ]),
      },
      ...comun,
    },
  ];
}
