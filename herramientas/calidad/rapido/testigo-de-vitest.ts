/** Cada archivo de prueba lleva su propio diario. Va en `setupFiles`, antes que la prueba. */
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, expect } from 'vitest';
import { avisarALosHijos, vigilar } from './testigo.ts';

const carpeta = process.env['ESTRATOS_DIARIOS'];
if (carpeta === undefined) throw new Error('Falta ESTRATOS_DIARIOS: esta configuración es de `pnpm rapido`');

const diario = join(carpeta, `${randomUUID()}.jsonl`);
avisarALosHijos(diario);
const anotar = vigilar(diario);
// Se registra lo primero, así que se ejecuta lo último. Sin esta línea, el diario no cuenta.
afterAll(() => {
  anotar('prueba', expect.getState().testPath ?? '');
});
