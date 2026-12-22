/**
 * Lo que razona un compilador al traducir tres sentencias:
 *
 *     int f(int *a, B *b) {
 *         *a = 1;
 *         *b = 0;      // o memcpy(b, &cero, sizeof cero)
 *         return *a;
 *     }
 *
 * Después de la primera sabe que `*a` vale 1. La segunda escribe por otro puntero, y la única pregunta es
 * si puede haber caído en el mismo sitio. Si no puede, la lectura sobra.
 */
import { permisoEnC } from '../ins-tipo-efectivo/tipos.ts';
import type { Tipo } from '../ins-tipo-efectivo/tipos.ts';

export type Forma = 'asignar' | 'copiar';
export type Opcion = 'sin-optimizar' | 'o2' | 'o2-sin-regla';

export interface Programa {
  /** El tipo `B` del segundo puntero. */
  readonly tipo: Tipo;
  readonly forma: Forma;
  readonly opcion: Opcion;
}

/** Con qué se queda el compilador al ver la segunda escritura. */
export type Decision =
  'no-recuerda' | 'copia-bytes' | 'sin-regla' | 'pueden-coincidir' | 'no-pueden-coincidir';

export interface Traduccion {
  readonly decision: Decision;
  /** ¿Escribe una instrucción que lea `*a` de la memoria? */
  readonly lee: boolean;
  /** Lo que devuelve `f` cuando los dos punteros guardan la misma dirección. */
  readonly devuelve: 0 | 1;
}

export function decidir({ tipo, forma, opcion }: Programa): Decision {
  if (opcion === 'sin-optimizar') return 'no-recuerda';
  if (forma === 'copiar') return 'copia-bytes';
  if (opcion === 'o2-sin-regla') return 'sin-regla';
  return permisoEnC('int', tipo).permitido ? 'pueden-coincidir' : 'no-pueden-coincidir';
}

export function compilar(programa: Programa): Traduccion {
  const decision = decidir(programa);
  const lee = decision !== 'no-pueden-coincidir';
  return { decision, lee, devuelve: lee ? 0 : 1 };
}
