/**
 * Lo que solo se ve en una traza de Nsight Systems: cuánto dura cada kernel con los datos recién llegados,
 * cuánto pasa desde que vuelve una llamada hasta que su orden empieza en la GPU, desde que acaba una orden
 * hasta que empieza la siguiente de su stream, y desde que la GPU termina hasta que el procesador se entera.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import type { MedidasDeEnvios } from '#dominio/laboratorios/lab12/envios/maquina.ts';
import type { Fase } from '#dominio/laboratorios/lab12/envios/programa.ts';
import { mediana } from '../comun/gpu.ts';

const NSYS = process.env['NSYS'] ?? 'nsys';
const CERROJO = '/tmp/estratos-gpu.lock';

const enGpu = z.object({
  desde: z.number(),
  hasta: z.number(),
  stream: z.number(),
  clase: z.number(),
  bytes: z.number(),
  llamada: z.number(),
});
type Orden = z.infer<typeof enGpu>;
const enCpu = z.object({ desde: z.number(), hasta: z.number(), nombre: z.string(), llamada: z.number() });

/** Ciclos que gira el kernel testigo de `tuberia.cu`. */
const CICLOS = 3_000_000;

export interface Trazado {
  /** Lo que tardaría el kernel según los bytes de su trozo con la GPU a `mhz`. */
  readonly kernels: readonly { readonly bytes: number; readonly ns: number }[];
  readonly arranque: MedidasDeEnvios['arranque'];
  readonly traspaso: MedidasDeEnvios['traspaso'];
  readonly aviso: MedidasDeEnvios['aviso'];
}

/** Ejecuta `binario` con esos casos dentro de Nsight Systems y devuelve la base de datos de la traza. */
function ejecutarConTraza(binario: string, entrada: string): DatabaseSync {
  const destino = join(mkdtempSync(join(tmpdir(), 'estratos-traza-')), 'traza');
  execFileSync(
    'flock',
    [
      CERROJO,
      NSYS,
      'profile',
      '-t',
      'cuda',
      '-o',
      destino,
      '--export=sqlite',
      '--force-overwrite=true',
      binario,
    ],
    { input: entrada, stdio: ['pipe', 'ignore', 'ignore'] },
  );
  return new DatabaseSync(`${destino}.sqlite`, { readOnly: true });
}

/** Una muestra por cada vez que se ve una cosa; de cada una interesa la mediana. */
class Muestras {
  readonly #por = new Map<string, number[]>();
  apuntar(cual: string, ns: number): void {
    this.#por.set(cual, [...(this.#por.get(cual) ?? []), ns]);
  }
  de(cual: string): number {
    const suyas = this.#por.get(cual) ?? [];
    if (suyas.length < 3) throw new Error(`La traza solo tiene ${suyas.length} muestras de «${cual}»`);
    return Math.round(mediana(suyas));
  }
}

const faseDe = ({ clase }: Orden): Fase => (['calculo', 'ida', 'vuelta'] as const)[clase] ?? 'calculo';

export function trazar(binario: string, entrada: string, mhz: number): Trazado {
  const base = ejecutarConTraza(binario, entrada);
  // Clase 1 es la copia de ida y clase 2 la de vuelta; a los kernels se les da la 0. Cada bloque de un
  // kernel son 256 hilos, y cada hilo trabaja con un float.
  const todas = z.array(enGpu).parse(
    base
      .prepare(
        `SELECT start AS desde, end AS hasta, streamId AS stream, copyKind AS clase, bytes, correlationId AS llamada
           FROM CUPTI_ACTIVITY_KIND_MEMCPY
         UNION ALL
         SELECT start, end, streamId, 0, gridX * 1024, correlationId FROM CUPTI_ACTIVITY_KIND_KERNEL
         ORDER BY desde`,
      )
      .all(),
  );
  const llamadas = z.array(enCpu).parse(
    base
      .prepare(
        `SELECT r.start AS desde, r.end AS hasta, s.value AS nombre, r.correlationId AS llamada
           FROM CUPTI_ACTIVITY_KIND_RUNTIME r JOIN StringIds s ON s.id = r.nameId ORDER BY r.start`,
      )
      .all(),
  );
  base.close();
  const duraciones = new Map<number, number[]>();
  const delTestigo = Math.max(...todas.map(({ stream }) => stream));
  // Entre un testigo y el siguiente, los kernels se guardan sin contar. Si los dos vieron la misma
  // frecuencia, valen; si cambió por el camino, no se sabe a cuál fueron y se tiran.
  let frecuencia = 0;
  let porContar: Orden[] = [];
  const contarHasta = (otra: number): void => {
    if (Math.abs(otra / frecuencia - 1) < 0.02) {
      for (const { bytes, desde, hasta } of porContar) {
        duraciones.set(bytes, [...(duraciones.get(bytes) ?? []), ((hasta - desde) * otra) / mhz]);
      }
    }
    frecuencia = otra;
    porContar = [];
  };
  const muestras = new Muestras();
  const vuelve = new Map(llamadas.map(({ llamada, hasta }) => [llamada, hasta]));
  let previa: Orden | undefined;
  const ordenes: Orden[] = [];
  for (const orden of todas) {
    const fase = faseDe(orden);
    if (orden.stream === delTestigo) {
      if (fase === 'calculo') contarHasta((CICLOS * 1000) / (orden.hasta - orden.desde));
      continue;
    }
    ordenes.push(orden);
    const encolada = vuelve.get(orden.llamada) ?? orden.desde;
    if (fase === 'calculo') porContar.push(orden);
    if (previa === undefined || previa.hasta < encolada) apuntarArranque(fase, orden.desde - encolada);
    // La orden ya estaba en la cola cuando acabó la anterior: lo que tarda en empezar es el traspaso.
    else if (previa.stream === orden.stream && previa.hasta > encolada + 5000) {
      muestras.apuntar(`${faseDe(previa)}-${fase}`, orden.desde - previa.hasta);
    }
    previa = orden;
  }
  function apuntarArranque(fase: Fase, ns: number): void {
    if (ns >= 0) muestras.apuntar(`arranque ${fase}`, ns);
  }
  const finales = ordenes.map(({ hasta }) => hasta).sort((a, b) => a - b);
  for (const { desde, hasta, nombre } of llamadas) {
    const cual = /^cuda(Stream|Event|Device)Synchronize/u.exec(nombre)?.[1];
    if (cual === undefined) continue;
    // La última orden que acabó mientras el procesador esperaba.
    const fin = finales.findLast((uno) => uno < hasta);
    if (fin !== undefined && fin > desde) muestras.apuntar(`aviso ${cual}`, hasta - fin);
  }
  return {
    kernels: [...duraciones]
      .sort(([a], [b]) => a - b)
      .map(([bytes, suyas]) => ({ bytes, ns: mediana(suyas) })),
    arranque: {
      ida: muestras.de('arranque ida'),
      calculo: muestras.de('arranque calculo'),
      vuelta: muestras.de('arranque vuelta'),
    },
    traspaso: {
      'ida-calculo': muestras.de('ida-calculo'),
      'calculo-vuelta': muestras.de('calculo-vuelta'),
      'vuelta-ida': muestras.de('vuelta-ida'),
    },
    aviso: {
      stream: muestras.de('aviso Stream'),
      evento: muestras.de('aviso Event'),
      todo: muestras.de('aviso Device'),
    },
  };
}
