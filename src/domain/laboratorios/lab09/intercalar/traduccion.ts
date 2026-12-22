/**
 * A qué instrucción lleva cada línea en las dos máquinas de la mesa: la que emite Clang 21 con `-O2` para
 * x86-64 y para ARMv8.0, sin las extensiones atómicas de ARMv8.1. `pruebas/lab09/intercalar/traducir.ts` lo
 * compila y las pruebas lo comparan. Un `mutex` es una llamada a la biblioteca de hilos.
 */
import type { Regla } from './ordenes.ts';
import { adquiere, libera, ordenDe, type Instruccion, type Orden, type Programa } from './programa.ts';

/** `ldxr`, `ldaxr`, `stxr`, `stlxr`: la `a` es de *acquire* y la `l`, de *release*. */
const exclusivas = (orden: Orden | null): string =>
  `${adquiere(orden) ? 'ldaxr' : 'ldxr'} … ${libera(orden) ? 'stlxr' : 'stxr'}`;

function enX86(instruccion: Instruccion, orden: Orden | null): string {
  switch (instruccion.tipo) {
    case 'cargar':
    case 'esperar':
      return 'mov';
    case 'guardar':
      return orden === 'seq_cst' ? 'xchg' : 'mov';
    case 'sumar':
      if (instruccion.registro !== undefined) return 'lock xadd';
      return instruccion.operando === 1 ? 'lock inc' : 'lock add';
    case 'intercambiar':
    case 'girar':
      return 'xchg';
    case 'valla':
      return orden === 'seq_cst' ? 'lock or' : 'nada';
    case 'bloquear':
      return 'pthread_mutex_lock';
    case 'desbloquear':
      return 'pthread_mutex_unlock';
  }
}

function enArm(instruccion: Instruccion, orden: Orden | null): string {
  switch (instruccion.tipo) {
    case 'cargar':
    case 'esperar':
      return adquiere(orden) ? 'ldar' : 'ldr';
    case 'guardar':
      return libera(orden) ? 'stlr' : 'str';
    case 'sumar':
    case 'intercambiar':
    case 'girar':
      return exclusivas(orden);
    case 'bloquear':
      return 'pthread_mutex_lock';
    case 'desbloquear':
      return 'pthread_mutex_unlock';
    case 'valla':
      return orden === 'acquire' ? 'dmb ishld' : 'dmb ish';
  }
}

/** La instrucción que hace el trabajo de la línea en esa máquina; `null` si la regla no es una máquina. */
export function instruccionEn(regla: Regla, programa: Programa, instruccion: Instruccion): string | null {
  const orden = ordenDe(programa, instruccion);
  if (regla === 'x86') return enX86(instruccion, orden);
  return regla === 'armv8' ? enArm(instruccion, orden) : null;
}
