/**
 * pnpm evidencia:comprobar
 *
 * Comprueba sin ejecutar nada que toda la evidencia del repositorio está al día: que cada resultado es
 * de las fuentes que hay ahora, que encaja con su esquema, que sigue cumpliendo lo que espera su
 * manifiesto y que no delata la máquina en la que se generó. No necesita compiladores.
 */
import { revisarEjemplos } from '#infra/evidencia/carpetas.ts';

const problemas = await revisarEjemplos(process.cwd());
if (problemas.length === 0) {
  console.log('La evidencia está al día.');
} else {
  for (const problema of problemas) console.error(problema);
  console.error(
    `\n${String(problemas.length)} problema${problemas.length === 1 ? '' : 's'} en la evidencia.`,
  );
  process.exitCode = 1;
}
