/**
 * Cómo adivina un procesador a dónde va un salto indirecto. La manera más sencilla es apostar por el último sitio al que saltó,
 * que es lo que hace `cachegrind`. La otra recuerda a dónde se fue cada vez después de los dos últimos saltos, y así aprende
 * los turnos.
 */
export type Apuesta = 'la-ultima' | 'por-historia';

/** Una clase, por su lugar en `CLASES`. */
export type Clase = 0 | 1 | 2 | 3;
export const CLASES = [
  { nombre: 'Doble', hace: '2x' },
  { nombre: 'Mitad', hace: 'x/2' },
  { nombre: 'Otro', hace: 'x+1' },
  { nombre: 'Menos', hace: 'x−1' },
] as const;
export const TODAS: readonly Clase[] = [0, 1, 2, 3];

/** Lo que recuerda: los dos últimos destinos y, detrás de cada pareja que ha visto, a dónde se fue. */
export interface Recuerdo {
  readonly ultimos: readonly Clase[];
  readonly trasCada: Readonly<Record<string, Clase>>;
}
export const NADA: Recuerdo = { ultimos: [], trasCada: {} };

export const claveDe = (ultimos: readonly Clase[]): string => ultimos.slice(-2).join('');

/** Por quién apuesta, o `null` si todavía no ha visto ningún salto. */
export function porQuien(apuesta: Apuesta, { ultimos, trasCada }: Recuerdo): Clase | null {
  const ultima = ultimos.at(-1) ?? null;
  if (apuesta === 'la-ultima' || ultimos.length < 2) return ultima;
  return trasCada[claveDe(ultimos)] ?? ultima;
}

export const recordar = ({ ultimos, trasCada }: Recuerdo, va: Clase): Recuerdo => ({
  ultimos: [...ultimos, va].slice(-2),
  trasCada: ultimos.length < 2 ? trasCada : { ...trasCada, [claveDe(ultimos)]: va },
});
