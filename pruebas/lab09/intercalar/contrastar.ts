/**
 * Contraste largo de la mesa `intercalar` contra la referencia, repartido entre varios hilos:
 *
 *   nice -n 10 node pruebas/lab09/intercalar/contrastar.ts --programas 20000 --semilla 9 --hilos 4
 *
 * Deja el resumen en `resultados/referencia.json`. La CI repite un trozo pequeño y comprueba ese archivo.
 */
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { programasAlAzar } from './al-azar.ts';
import { compararPrograma } from './comparar.ts';

export interface Resumen {
  readonly programas: number;
  readonly conDiferencias: number;
  readonly finales: number;
  readonly conCarrera: number;
  readonly normaDistinta: number;
  readonly armPermiteMas: number;
}

const NADA: Resumen = {
  programas: 0,
  conDiferencias: 0,
  finales: 0,
  conCarrera: 0,
  normaDistinta: 0,
  armPermiteMas: 0,
};

const sumar = (a: Resumen, b: Resumen): Resumen => ({
  programas: a.programas + b.programas,
  conDiferencias: a.conDiferencias + b.conDiferencias,
  finales: a.finales + b.finales,
  conCarrera: a.conCarrera + b.conCarrera,
  normaDistinta: a.normaDistinta + b.normaDistinta,
  armPermiteMas: a.armPermiteMas + b.armPermiteMas,
});

interface Trozo {
  readonly semilla: number;
  readonly programas: number;
  readonly hilo: number;
  readonly hilos: number;
}

const esTrozo = (dato: unknown): dato is Trozo =>
  typeof dato === 'object' &&
  dato !== null &&
  ['semilla', 'programas', 'hilo', 'hilos'].every((clave) => clave in dato);

function contrastarTrozo({ semilla, programas, hilo, hilos }: Trozo): Resumen {
  let resumen = NADA;
  let numero = 0;
  for (const programa of programasAlAzar(semilla, programas)) {
    numero += 1;
    if (numero % hilos !== hilo) continue;
    const { diferencias, finales, conCarrera, normaDistinta, armPermiteMas } = compararPrograma(programa);
    if (diferencias.length > 0) {
      process.stderr.write(`Programa ${numero}: ${diferencias.join('\n')}\n${JSON.stringify(programa)}\n`);
    }
    resumen = sumar(resumen, {
      programas: 1,
      conDiferencias: Number(diferencias.length > 0),
      finales,
      conCarrera: Number(conCarrera),
      normaDistinta: Number(normaDistinta),
      armPermiteMas: Number(armPermiteMas),
    });
  }
  return resumen;
}

async function repartir(semilla: number, programas: number, hilos: number): Promise<void> {
  const trozos = await Promise.all(
    Array.from(
      { length: hilos },
      (_, hilo) =>
        new Promise<Resumen>((resolver, rechazar) => {
          const obrero = new Worker(new URL(import.meta.url), {
            workerData: { semilla, programas, hilo, hilos } satisfies Trozo,
          });
          obrero.once('message', resolver);
          obrero.once('error', rechazar);
        }),
    ),
  );
  const resumen = trozos.reduce(sumar, NADA);
  const texto = `${JSON.stringify({ semilla, ...resumen }, null, 2)}\n`;
  writeFileSync(new URL('resultados/referencia.json', import.meta.url), texto);
  process.stdout.write(texto);
}

if (isMainThread) {
  const { values } = parseArgs({
    options: {
      programas: { type: 'string', default: '1000' },
      semilla: { type: 'string', default: '9' },
      hilos: { type: 'string', default: '4' },
    },
  });
  await repartir(Number(values.semilla), Number(values.programas), Number(values.hilos));
} else {
  const trozo: unknown = workerData;
  if (esTrozo(trozo)) parentPort?.postMessage(contrastarTrozo(trozo));
}
