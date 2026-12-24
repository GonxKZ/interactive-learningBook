/**
 * Reparte el análisis de los capítulos entre varios hilos. Analizar MDX es casi todo el trabajo de la
 * comprobación, y cada capítulo se analiza sin mirar a los demás.
 */
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import type { Analizador } from '#infra/contenido/contenido.ts';

export interface Encargo {
  readonly id: string;
  readonly fuente: string;
}
export type Entrega = Awaited<ReturnType<Analizador>>;

/** Un hilo nuevo tarda en calentarse. Medido con 24 capítulos reales, cuatro hilos no ganaban nada. */
const CAPITULOS_POR_HILO = 20;
const HILOS_COMO_MUCHO = 8;

export function cuantosHilos(capitulos: number, procesadores = availableParallelism()): number {
  const hilos = Math.min(Math.floor(capitulos / CAPITULOS_POR_HILO), HILOS_COMO_MUCHO, procesadores - 1);
  return hilos < 2 ? 0 : hilos;
}

interface Pendiente extends Encargo {
  readonly listo: (entrega: Entrega) => void;
  readonly fallo: (error: Error) => void;
}

export interface Analizadores {
  readonly analizar: (...capitulo: Parameters<Analizador>) => Promise<Entrega>;
  readonly cerrar: () => Promise<void>;
}

const hiloNuevo = (): Worker => new Worker(new URL('./hilo.ts', import.meta.url));

/**
 * Cada hilo recibe un capítulo cuando ha entregado el anterior, así ninguno espera a los largos. Arranca cuando hace
 * falta: si solo ha cambiado un capítulo, basta con uno.
 */
export function abrirAnalizadores(hilosComoMucho: number, arrancar = hiloNuevo): Analizadores {
  const cola: Pendiente[] = [];
  const todos: Worker[] = [];
  const libres: Worker[] = [];
  const enCurso = new Map<Worker, Pendiente>();

  const otro = (): Worker | undefined => {
    if (todos.length >= hilosComoMucho) return undefined;
    const hilo = arrancar();
    hilo.on('message', (entrega: Entrega) => {
      enCurso.get(hilo)?.listo(entrega);
      enCurso.delete(hilo);
      libres.push(hilo);
      repartir();
    });
    hilo.on('error', (error) => {
      for (const { fallo } of [...enCurso.values(), ...cola.splice(0)]) {
        fallo(error instanceof Error ? error : new Error(String(error)));
      }
      enCurso.clear();
    });
    todos.push(hilo);
    return hilo;
  };

  const repartir = (): void => {
    while (cola.length > 0) {
      const hilo = libres.pop() ?? otro();
      if (hilo === undefined) return;
      const encargo = cola.shift();
      if (encargo === undefined) return;
      enCurso.set(hilo, encargo);
      hilo.postMessage({ id: encargo.id, fuente: encargo.fuente } satisfies Encargo);
    }
  };

  return {
    analizar: (id, fuente) =>
      new Promise((listo, fallo) => {
        cola.push({ id, fuente, listo, fallo });
        repartir();
      }),
    cerrar: async () => {
      await Promise.all(todos.map((hilo) => hilo.terminate()));
    },
  };
}
