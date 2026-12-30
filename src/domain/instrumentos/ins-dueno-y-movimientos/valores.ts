/** Dónde está cada valor que ha salido hasta ahora. */
import type { Llamada, Paso, Variable, Visto } from './ejecutar.ts';

export type Situacion =
  | { readonly clase: 'de'; readonly variable: Variable }
  | { readonly clase: 'dentro'; readonly de: number }
  /** Ha salido de una función y todavía no lo ha recibido nadie. */
  | { readonly clase: 'en-camino' }
  | {
      readonly clase: 'destruido';
      readonly orden: number;
      readonly linea: number;
      readonly de: string | null;
    };
export interface Localizado {
  readonly id: number;
  readonly visto: Visto;
  readonly situacion: Situacion;
}

/** El valor y todos los que tiene dentro, con el que los contiene. */
function conLosDeDentro(
  visto: Visto,
  padre: number | null = null,
): readonly (readonly [Visto, number | null])[] {
  return [[visto, padre], ...visto.dentro.flatMap((uno) => conLosDeDentro(uno, visto.id))];
}
const deEstePaso = ({ hechos, llamadas }: Paso): readonly Visto[] => [
  ...hechos.flatMap((hecho) =>
    'valor' in hecho ? [hecho.valor] : hecho.que === 'entra' ? hecho.lleva.map(({ valor }) => valor) : [],
  ),
  ...tienenLas(llamadas).map(([, tiene]) => tiene),
];
const tienenLas = (llamadas: readonly Llamada[]): readonly (readonly [Variable, Visto])[] =>
  llamadas.flatMap(({ variables }) =>
    variables.flatMap((variable) =>
      variable.tiene === null || variable.tiene.id === null ? [] : [[variable, variable.tiene] as const],
    ),
  );

/** Los valores con dueño, por el orden en que han ido saliendo. */
export function localizar(pasos: readonly Paso[]): readonly Localizado[] {
  const vistos = new Map<number, Visto>();
  const donde = new Map<number, Situacion>();
  for (const paso of pasos) {
    for (const [visto] of deEstePaso(paso).flatMap((uno) => conLosDeDentro(uno)))
      if (visto.id !== null) vistos.set(visto.id, visto);
    for (const hecho of paso.hechos)
      if (hecho.que === 'destruye')
        for (const [{ id }] of conLosDeDentro(hecho.valor))
          if (id !== null)
            donde.set(id, { clase: 'destruido', orden: hecho.orden, linea: paso.linea, de: hecho.de });
  }
  for (const [variable, tiene] of tienenLas(pasos.at(-1)?.llamadas ?? []))
    for (const [{ id }, padre] of conLosDeDentro(tiene))
      if (id !== null)
        donde.set(id, padre === null ? { clase: 'de', variable } : { clase: 'dentro', de: padre });
  return [...vistos].map(([id, visto]) => ({
    id,
    visto,
    situacion: donde.get(id) ?? { clase: 'en-camino' },
  }));
}
