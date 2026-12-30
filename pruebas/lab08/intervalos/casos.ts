/** Casos al azar, siempre los mismos: los genera una semilla fija y los usan el programa y el motor. */
import { CUANTO_COMO_MUCHO, ESTRATEGIAS, normalizar } from '#dominio/laboratorios/lab08/intervalos/modelo.ts';
import type { Forma, Operacion } from '#dominio/laboratorios/lab08/intervalos/modelo.ts';
import { crearDado } from '../comun/dado.ts';

export const SEMILLA = 20_261_225;
const OPERACIONES_POR_CASO = 40;
/** Los elementos que tiene como mucho un caso. */
export const ELEMENTOS = 64;

export interface Caso {
  readonly forma: Forma;
  readonly operaciones: readonly Operacion[];
}

export function generarCasos(cuantos: number): readonly Caso[] {
  const tirar = crearDado(SEMILLA);
  return Array.from({ length: cuantos }, (_, orden): Caso => {
    const estrategia = ESTRATEGIAS[orden % ESTRATEGIAS.length] ?? 'fenwick';
    const n = [8, 16, 32, ELEMENTOS][tirar(0, 3)] ?? 16;
    const elegir = (): number => tirar(1, n);
    return {
      forma: normalizar({ estrategia, inicial: Array.from({ length: n }, () => tirar(-50, 50)) }),
      operaciones: Array.from({ length: OPERACIONES_POR_CASO }, (): Operacion => {
        const uno = elegir();
        // Uno de cada tres tramos es de un solo elemento. En los demás los extremos salen al azar.
        const otro = tirar(0, 2) === 0 ? uno : elegir();
        const cuanto = tirar(1, 3) * (tirar(0, 1) === 0 ? 1 : -1);
        return {
          tipo: tirar(0, 1) === 0 ? 'preguntar' : 'anadir',
          desde: Math.min(uno, otro),
          hasta: Math.max(uno, otro),
          // Con números pequeños las notas se anulan a menudo; con grandes, casi nunca.
          cuanto: tirar(0, 4) === 0 ? cuanto * Math.floor(CUANTO_COMO_MUCHO / 3) : cuanto,
        };
      }),
    };
  });
}
