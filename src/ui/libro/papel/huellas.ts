/** Lo que lleva escrito la tira del tiempo: los números de su regla y la huella de cada paso que ha dado la historia. */
import type { Reproduccion } from '#aplicacion/laboratorio/reproductor.ts';

/** Con más, las cifras se juntan y ya no se leen. */
const MAXIMO_DE_NUMEROS = 11;
/** Con más, las huellas se juntan y solo se dejan las que dicen algo. */
const MAXIMO_DE_HUELLAS = 160;

const SALTOS = [1, 2, 5];

/** El menor salto redondo (1, 2, 5, 10, 20…) con el que caben. */
function saltoDe(total: number): number {
  for (let orden = 1; ; orden *= 10) {
    const salto = SALTOS.find((uno) => total / (uno * orden) <= MAXIMO_DE_NUMEROS - 1);
    if (salto !== undefined) return salto * orden;
  }
}

export function numerosDe(total: number): readonly number[] {
  if (total === 0) return [0];
  const salto = saltoDe(total);
  // El último se escribe siempre; el redondo que tenga demasiado cerca le deja el sitio.
  const redondos = Array.from({ length: Math.ceil(total / salto) }, (_, lugar) => lugar * salto);
  return [...redondos.filter((numero) => total - numero >= salto / 2), total];
}

export interface Huella {
  readonly marca: number;
  /** Las historias que avanzaron en esa marca. */
  readonly pistas: readonly number[];
  /** Lo decidió el lector. */
  readonly propia: boolean;
  /** Ese paso cambió la pieza que se está mirando. */
  readonly suya: boolean;
}

export function huellasDe<Configuracion, Estado, Accion, Suceso>(
  { pistas, marcas }: Reproduccion<Configuracion, Estado, Accion, Suceso>,
  mirada: { readonly pista: number; readonly pasos: readonly number[] } | null,
): readonly Huella[] {
  const caben = marcas.length <= MAXIMO_DE_HUELLAS;
  return marcas.flatMap((lugares, marca) => {
    const antes = marcas[marca - 1];
    if (antes === undefined) return [];
    const movidas = lugares.flatMap((paso, cual) => (paso === antes[cual] ? [] : [cual]));
    const pasoDe = (cual: number): number => lugares[cual] ?? 0;
    const propia = movidas.some((cual) => pistas[cual]?.pasos[pasoDe(cual) - 1]?.propio === true);
    const suya =
      mirada !== null && movidas.includes(mirada.pista) && mirada.pasos.includes(pasoDe(mirada.pista));
    return caben || propia || suya ? [{ marca, pistas: movidas, propia, suya }] : [];
  });
}
