/**
 * Lo que dicen los compiladores cuando un programa de la escena libre no compila, copiado de su salida. Lo comprueba
 * `pruebas/texto-y-tiempo/elecciones.prueba.ts` con lo que guardó `elegir.ts` al compilarlos.
 */
import type { ReglaIncumplida } from './analisis.ts';

export interface Diagnostico {
  readonly gcc: string;
  readonly clang: string;
  /** Qué ha pasado, para quien aún no sabe leer esos mensajes. */
  readonly enClaro: string;
}

export const DIAGNOSTICOS: Partial<Readonly<Record<ReglaIncumplida, Diagnostico>>> = {
  'inicializador-no-constante': {
    gcc: 'initializer element is not constant',
    clang: 'initializer element is not a compile-time constant',
    enClaro:
      'En C, lo que existe desde antes de `main` tiene que empezar con una constante, porque hay que saber su valor antes de arrancar.',
  },
  'hilo-sin-static': {
    gcc: "function-scope 'x' implicitly auto and declared '_Thread_local'",
    clang: "'_Thread_local' variables must have global storage",
    enClaro:
      'En C, dentro de una función `thread_local` no va sola. Hay que escribir también `static` o `extern`.',
  },
};
