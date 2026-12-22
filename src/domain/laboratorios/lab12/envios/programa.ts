/**
 * El programa que ejecuta el procesador en la mesa `envios`: un trabajo partido en trozos, y por cada
 * trozo tres órdenes encoladas en su stream (subir los datos, calcular, bajar el resultado). Después,
 * según cómo espere, se queda quieto hasta que la GPU acaba o usa cada resultado en cuanto llega.
 *
 * Es el mismo programa que ejecuta `pruebas/lab12/envios/tuberia.cu` en la GPU de verdad.
 */

/** Memoria corriente del programa, que la GPU no puede leer directamente, o memoria fijada. */
export type Memoria = 'fijada' | 'paginable';

/** Los dos kernels de la mesa: pocas cuentas por byte o muchas. */
export type Calculo = 'ligero' | 'pesado';

/**
 * Cómo espera el procesador los resultados:
 * - `al-final`: encola todo y espera a que la GPU termine;
 * - `cada-trozo`: espera a su stream después de encolar cada trozo;
 * - `por-evento`: anota un evento detrás de cada trozo y espera a cada uno antes de usarlo;
 * - `ninguna`: usa los resultados sin esperar, que es un error.
 */
export type Espera = 'al-final' | 'cada-trozo' | 'por-evento' | 'ninguna';

export type Fase = 'ida' | 'calculo' | 'vuelta';

export const FASES: readonly Fase[] = ['ida', 'calculo', 'vuelta'];

/** Los límites de lo que se puede pedir en la mesa. */
export const MAXIMO = { trozos: 64, streams: 8, bytes: 2 ** 28 } as const;

export interface Plan {
  readonly memoria: Memoria;
  /** Bytes de entrada, que son también los de salida. */
  readonly bytes: number;
  readonly trozos: number;
  /** El stream de cada trozo, numerados desde 1. */
  readonly streams: readonly number[];
  readonly calculo: Calculo;
  readonly espera: Espera;
  /** Si el procesador suma los `float` de cada resultado. */
  readonly usar: boolean;
}

export type Instruccion =
  | { readonly tipo: 'encolar'; readonly trozo: number; readonly fase: Fase }
  | { readonly tipo: 'anotar-evento'; readonly trozo: number }
  | { readonly tipo: 'esperar-evento'; readonly trozo: number }
  | { readonly tipo: 'esperar-stream'; readonly trozo: number; readonly stream: number }
  /** La del programa es la 0. Las que mete el lector se numeran según las va metiendo. */
  | { readonly tipo: 'esperar-todo'; readonly numero: number }
  | { readonly tipo: 'usar'; readonly trozo: number };

/** Alineación de los trozos: así cada uno empieza donde le conviene a la copia. */
export const ALINEACION = 256;

/** Trozos iguales, múltiplos de 256 bytes; el último se queda con lo que sobra. */
export function partir(bytes: number, trozos: number): readonly number[] {
  const igual = Math.floor(bytes / trozos / ALINEACION) * ALINEACION;
  return Array.from({ length: trozos }, (_, i) => (i === trozos - 1 ? bytes - igual * (trozos - 1) : igual));
}

/** Un trozo a cada stream por turnos. */
export function repartir(trozos: number, streams: number): readonly number[] {
  return Array.from({ length: trozos }, (_, i) => (i % streams) + 1);
}

const entre = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, Math.round(Number.isFinite(valor) ? valor : minimo)));

/** El plan más parecido al que se pide que la máquina puede ejecutar. */
export function ajustar(plan: Plan): Plan {
  const trozos = entre(plan.trozos, 1, MAXIMO.trozos);
  const bytes = entre(plan.bytes / 4, (trozos * ALINEACION) / 4, MAXIMO.bytes / 4) * 4;
  return {
    ...plan,
    trozos,
    bytes,
    streams: Array.from({ length: trozos }, (_, i) => entre(plan.streams[i] ?? 1, 1, MAXIMO.streams)),
  };
}

/** Una instrucción escrita como en el programa de CUDA. */
export function escribir(instruccion: Instruccion, plan: Plan): string {
  const stream = (trozo: number): string => `s${String(plan.streams[trozo - 1] ?? 1)}`;
  switch (instruccion.tipo) {
    case 'encolar': {
      const { trozo, fase } = instruccion;
      const quien = `trozo[${String(trozo)}]`;
      if (fase === 'calculo') return `trabajar<<<bloques, 256, 0, ${stream(trozo)}>>>(gpu.${quien})`;
      return fase === 'ida'
        ? `cudaMemcpyAsync(gpu.${quien}, datos.${quien}, bytes, cudaMemcpyHostToDevice, ${stream(trozo)})`
        : `cudaMemcpyAsync(datos.${quien}, gpu.${quien}, bytes, cudaMemcpyDeviceToHost, ${stream(trozo)})`;
    }
    case 'anotar-evento':
      return `cudaEventRecord(listo[${String(instruccion.trozo)}], ${stream(instruccion.trozo)})`;
    case 'esperar-evento':
      return `cudaEventSynchronize(listo[${String(instruccion.trozo)}])`;
    case 'esperar-stream':
      return `cudaStreamSynchronize(s${String(instruccion.stream)})`;
    case 'esperar-todo':
      return 'cudaDeviceSynchronize()';
    case 'usar':
      return `total += sumar(datos.trozo[${String(instruccion.trozo)}])`;
  }
}

function usarTodos(plan: Plan): readonly Instruccion[] {
  if (!plan.usar) return [];
  return Array.from({ length: plan.trozos }, (_, i) => ({ tipo: 'usar', trozo: i + 1 }) as const);
}

export function programa(plan: Plan): readonly Instruccion[] {
  const instrucciones: Instruccion[] = [];
  for (let trozo = 1; trozo <= plan.trozos; trozo += 1) {
    for (const fase of FASES) instrucciones.push({ tipo: 'encolar', trozo, fase });
    if (plan.espera === 'por-evento') instrucciones.push({ tipo: 'anotar-evento', trozo });
    if (plan.espera === 'cada-trozo') {
      instrucciones.push({ tipo: 'esperar-stream', trozo, stream: plan.streams[trozo - 1] ?? 1 });
      if (plan.usar) instrucciones.push({ tipo: 'usar', trozo });
    }
  }
  switch (plan.espera) {
    case 'al-final':
      return [...instrucciones, { tipo: 'esperar-todo', numero: 0 }, ...usarTodos(plan)];
    case 'ninguna':
      return [...instrucciones, ...usarTodos(plan), { tipo: 'esperar-todo', numero: 0 }];
    case 'por-evento':
      for (let trozo = 1; trozo <= plan.trozos; trozo += 1) {
        instrucciones.push({ tipo: 'esperar-evento', trozo });
        if (plan.usar) instrucciones.push({ tipo: 'usar', trozo });
      }
      return instrucciones;
    case 'cada-trozo':
      return instrucciones;
  }
}
