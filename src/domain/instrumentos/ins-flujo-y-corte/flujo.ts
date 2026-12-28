/** El agua que lleva cada tubo, los caminos por los que cabe más y hasta dónde se llega cuando ya no queda ninguno. */
import { destinoDe, origenDe } from './red.ts';
import type { Red } from './red.ts';

/** Una red con lo que cabe en cada tubo y lo que lleva. */
export interface ConAgua {
  readonly red: Red;
  readonly caben: readonly number[];
  readonly llevan: readonly number[];
}

/** Un tubo del camino. Al revés es devolver agua que ya pasaba por él. */
export interface Paso {
  readonly tubo: number;
  readonly alReves: boolean;
}

export interface Camino {
  readonly pasos: readonly Paso[];
  /** Los nudos por los que pasa, del origen al destino. */
  readonly nudos: readonly string[];
  /** Lo que cabe por él, que es lo que cabe por su paso más estrecho. */
  readonly cuanto: number;
}

/** Lo que cabe todavía en ese sentido. Al revés, lo que lleva. */
export const queda = ({ caben, llevan }: ConAgua, { tubo, alReves }: Paso): number =>
  alReves ? (llevan[tubo] ?? 0) : (caben[tubo] ?? 0) - (llevan[tubo] ?? 0);

/** Por dónde se puede salir de un nudo, en el orden en que están los tubos. */
export const salidasDe = (agua: ConAgua, nudo: string): readonly (Paso & { readonly a: string })[] =>
  agua.red.tubos
    .flatMap(({ de, a }, tubo) => [
      ...(de === nudo ? [{ tubo, alReves: false, a }] : []),
      ...(a === nudo ? [{ tubo, alReves: true, a: de }] : []),
    ])
    .filter((paso) => queda(agua, paso) > 0);

/** Todos los caminos por los que cabe algo, sin pasar dos veces por un nudo. Primero, los que tienen menos tubos. */
export function caminosDe(agua: ConAgua): readonly Camino[] {
  const destino = destinoDe(agua.red);
  const seguir = (camino: Camino): readonly Camino[] => {
    const aqui = camino.nudos.at(-1) ?? '';
    if (aqui === destino) return [camino];
    return salidasDe(agua, aqui)
      .filter(({ a }) => !camino.nudos.includes(a))
      .flatMap(({ a, ...paso }) =>
        seguir({
          pasos: [...camino.pasos, paso],
          nudos: [...camino.nudos, a],
          cuanto: Math.min(camino.cuanto, queda(agua, paso)),
        }),
      );
  };
  return seguir({ pasos: [], nudos: [origenDe(agua.red)], cuanto: Infinity }).toSorted(
    (uno, otro) => uno.pasos.length - otro.pasos.length,
  );
}

export const llenar = ({ llevan }: ConAgua, { pasos, cuanto }: Camino): readonly number[] =>
  pasos.reduce<readonly number[]>(
    (ahora, { tubo, alReves }) => ahora.with(tubo, (ahora[tubo] ?? 0) + (alReves ? -cuanto : cuanto)),
    llevan,
  );

/** Los litros que llegan: los que entran en el destino. */
export const llegan = ({ red, llevan }: ConAgua): number =>
  red.tubos.reduce<number>((suma, { a }, tubo) => suma + (a === destinoDe(red) ? (llevan[tubo] ?? 0) : 0), 0);

/** Los nudos a los que se llega todavía desde el origen. */
export function aLosQueSeLlega(agua: ConAgua): readonly string[] {
  const vistos = [origenDe(agua.red)];
  for (const nudo of vistos) {
    for (const { a } of salidasDe(agua, nudo)) if (!vistos.includes(a)) vistos.push(a);
  }
  return vistos;
}

export type Cruza = 'sale' | 'vuelve' | null;

/** Si un tubo pasa de un lado a otro del corte, y en qué sentido. */
export function comoCruza(
  { red }: Pick<ConAgua, 'red'>,
  tubo: number,
  ladoDelOrigen: readonly string[],
): Cruza {
  const { de = '', a = '' } = red.tubos[tubo] ?? {};
  const [sale, llega] = [ladoDelOrigen.includes(de), ladoDelOrigen.includes(a)];
  return sale === llega ? null : sale ? 'sale' : 'vuelve';
}

/** Lo que cabe por los tubos que salen del lado del origen. */
export const cabenPorElCorte = (agua: ConAgua, ladoDelOrigen: readonly string[]): number =>
  agua.caben.reduce<number>(
    (suma, cabe, tubo) => suma + (comoCruza(agua, tubo, ladoDelOrigen) === 'sale' ? cabe : 0),
    0,
  );
