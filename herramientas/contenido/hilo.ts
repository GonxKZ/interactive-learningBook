/** Un hilo que analiza los capítulos que le mandan. Lo arranca `analizadores.ts`. */
import { parentPort } from 'node:worker_threads';
import { leerCapitulo } from '#infra/contenido/lector.ts';
import type { Encargo, Entrega } from './analizadores.ts';

parentPort?.on('message', ({ id, fuente }: Encargo) => {
  const entrega: Entrega = leerCapitulo(id, fuente);
  parentPort?.postMessage(entrega);
});
