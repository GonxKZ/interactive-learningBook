/** Casos al azar, siempre los mismos: los genera una semilla fija y los usan el programa y el motor. */
import { normalizar } from '#dominio/laboratorios/lab08/secuencias/modelo.ts';
import type { Forma, Operacion } from '#dominio/laboratorios/lab08/secuencias/modelo.ts';
import {
  aplicarPlan,
  montar,
  motivoParaNoHacer,
  planear,
} from '#dominio/laboratorios/lab08/secuencias/planes.ts';
import { crearDado } from '../comun/dado.ts';
import type { Dado } from '../comun/dado.ts';

export const SEMILLA = 20_261_222;
const OPERACIONES_POR_CASO = 40;

export interface Caso {
  readonly forma: Forma;
  readonly operaciones: readonly Operacion[];
}

/** El vector del programa que no crece como el de GCC solo sabe hacer esto. */
const SIN_ITERADORES: ReadonlySet<Operacion['tipo']> = new Set(['anadir', 'meter', 'recorrer']);

function operacionAlAzar(tirar: Dado): Operacion {
  const valor = tirar(-99, 99);
  const posicion = tirar(0, 1) === 0 ? tirar(0, 8) : tirar(0, 80);
  const que = tirar(0, 13);
  if (que <= 2) return { tipo: 'quitar', posicion };
  if (que === 3) return { tipo: 'recorrer' };
  if (que <= 5) return { tipo: 'apuntar', posicion };
  if (que <= 7) return { tipo: 'seguir' };
  if (que === 8) return { tipo: 'meter-aqui', valor };
  if (que <= 11) return { tipo: 'meter', valor, posicion };
  return { tipo: 'anadir', valor, cuantos: tirar(0, 2) === 0 ? tirar(2, 30) : 1 };
}

/**
 * La mitad de los casos son listas. De los vectores, tres de cada cinco doblan. El motor dice qué operaciones se
 * pueden hacer en cada momento: un puntero perdido no se puede seguir, ni en el motor ni en el programa.
 */
export function generarCasos(cuantos: number): readonly Caso[] {
  const tirar = crearDado(SEMILLA);
  return Array.from({ length: cuantos }, (_, orden): Caso => {
    const forma = normalizar({
      estrategia: orden % 2 === 1 ? 'lista' : 'vector',
      crecimiento: (['doble', 'doble', 'doble', 'medio', 'sumando'] as const)[tirar(0, 4)] ?? 'doble',
      reserva: tirar(0, 1) === 0 ? 0 : tirar(1, 60),
      barajada: tirar(0, 1) === 0,
      principio: 0,
      inicial: Array.from({ length: [0, 1, 8, 40][tirar(0, 3)] ?? 8 }, () => tirar(-50, 50)),
    });
    const deGcc = forma.estrategia === 'lista' || forma.crecimiento === 'doble';
    const operaciones: Operacion[] = [];
    for (let estado = montar(forma); operaciones.length < OPERACIONES_POR_CASO;) {
      const operacion = operacionAlAzar(tirar);
      if (!deGcc && !SIN_ITERADORES.has(operacion.tipo)) continue;
      if (motivoParaNoHacer(estado, operacion) !== null) continue;
      operaciones.push(operacion);
      estado = aplicarPlan(estado, planear(estado, operacion));
    }
    return { forma, operaciones };
  });
}
