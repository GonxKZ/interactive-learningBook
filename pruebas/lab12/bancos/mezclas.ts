/**
 * Las cargas que mide `mezcla.cu`: dos distintas repartidas entre 16 warps, y una sola en un warp suelto.
 * Las usan el programa que mide y la prueba que compara.
 */
import { createHash } from 'node:crypto';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';

export type Modo = 'juntas' | 'sola' | 'espera';

export interface Mezcla {
  readonly modo: Modo;
  readonly una: readonly number[];
  readonly otra: readonly number[];
}

const CARRILES = Array.from({ length: 32 }, (_, carril) => carril);

/** Una carga que necesita justo estas pasadas: tantas palabras en el banco 0, y las demás en bancos libres. */
export const cargaDe = (pasadas: number): readonly number[] =>
  CARRILES.map((carril) => (carril < pasadas ? 32 * carril : carril));

const PASADAS = [1, 2, 3, 4, 5, 8, 16, 32] as const;

/** Cargas al azar en un rango de palabras: cuanto más pequeño, más carriles comparten la suya. */
const AL_AZAR = 60;

export function mezclas(): readonly Mezcla[] {
  let azar = crearAzar(2026);
  const tirar = (hasta: number): number => {
    const tirada = tirarEntero(azar, 0, hasta);
    azar = tirada.azar;
    return tirada.valor;
  };
  const cualquiera = (): readonly number[] => {
    const rango = [16, 64, 256, 1024][tirar(3)] ?? 1024;
    return CARRILES.map(() => tirar(rango - 1));
  };
  const parejas = PASADAS.flatMap((una, posicion) =>
    PASADAS.slice(posicion).map((otra): Mezcla => ({
      modo: 'juntas',
      una: cargaDe(una),
      otra: cargaDe(otra),
    })),
  );
  const alAzar = Array.from({ length: AL_AZAR }, (): Mezcla => ({
    modo: 'juntas',
    una: cualquiera(),
    otra: cualquiera(),
  }));
  const sueltas = (['sola', 'espera'] as const).flatMap((modo) =>
    PASADAS.map((pasadas): Mezcla => ({ modo, una: cargaDe(pasadas), otra: cargaDe(pasadas) })),
  );
  return [...parejas, ...alAzar, ...sueltas];
}

export const lineaDe = ({ modo, una, otra }: Mezcla): string => [modo, ...una, ...otra].join(' ');

export const huellaDeLasMezclas = (lista: readonly Mezcla[]): string =>
  createHash('sha256').update(lista.map(lineaDe).join('\n')).digest('hex');
