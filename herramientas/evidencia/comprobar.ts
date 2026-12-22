/**
 * pnpm evidencia:comprobar
 *
 * Comprueba sin ejecutar nada que toda la evidencia del repositorio está al día: que cada resultado es
 * de las fuentes que hay ahora, que encaja con su esquema, que sigue cumpliendo lo que espera su
 * manifiesto y que no delata la máquina en la que se generó. De los rayos X mira, por ahora, el
 * manifiesto y los trozos de código que señala. No necesita compiladores.
 *
 * Avisa, sin fallar, de los resultados que se tomaron con el procesador en ahorro de energía.
 */
import { medidasEnAhorro, revisarEjemplos } from '#infra/evidencia/carpetas.ts';
import { revisarEjecuciones } from '#infra/evidencia/ejecuciones.ts';
import { revisarRayosX } from '#infra/evidencia/rayosx.ts';

const [deEjemplos, deEjecuciones, deRayosX] = await Promise.all([
  revisarEjemplos(process.cwd()),
  revisarEjecuciones(process.cwd()),
  revisarRayosX(process.cwd()),
]);
for (const aviso of await medidasEnAhorro(process.cwd())) console.warn(`aviso: ${aviso}`);
const problemas = [...deEjemplos, ...deEjecuciones, ...deRayosX];
if (problemas.length === 0) {
  console.log('La evidencia está al día.');
} else {
  for (const problema of problemas) console.error(problema);
  console.error(
    `\n${String(problemas.length)} problema${problemas.length === 1 ? '' : 's'} en la evidencia.`,
  );
  process.exitCode = 1;
}
