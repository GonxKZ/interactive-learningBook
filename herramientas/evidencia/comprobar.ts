/**
 * pnpm evidencia:comprobar
 *
 * Comprueba sin ejecutar nada que toda la evidencia del repositorio está al día: que cada resultado es
 * de las fuentes que hay ahora, que encaja con su esquema, que sigue cumpliendo lo que espera su
 * manifiesto y que no delata la máquina en la que se generó. De los rayos X mira también que cada nota
 * encuentre su línea. No necesita compiladores.
 *
 * Avisa, sin fallar, de los resultados que se tomaron con el procesador en ahorro de energía, de los ejemplos
 * que miden y no tienen sus medidas, y de los rayos X que todavía no se han generado.
 */
import { medidasEnAhorro, revisarEjemplos } from '#infra/evidencia/carpetas.ts';
import { revisarEjecuciones } from '#infra/evidencia/ejecuciones.ts';
import { medicionesSinGuardar, revisarMediciones } from '#infra/evidencia/mediciones.ts';
import { rayosXSinGenerar, revisarRayosX } from '#infra/evidencia/rayosx.ts';

const [deEjemplos, deEjecuciones, deMediciones, deRayosX] = await Promise.all([
  revisarEjemplos(process.cwd()),
  revisarEjecuciones(process.cwd()),
  revisarMediciones(process.cwd()),
  revisarRayosX(process.cwd()),
]);
const avisos = await Promise.all([
  medidasEnAhorro(process.cwd()),
  medicionesSinGuardar(process.cwd()),
  rayosXSinGenerar(process.cwd()),
]);
for (const aviso of avisos.flat()) console.warn(`aviso: ${aviso}`);
const problemas = [...deEjemplos, ...deEjecuciones, ...deMediciones, ...deRayosX];
if (problemas.length === 0) {
  console.log('La evidencia está al día.');
} else {
  for (const problema of problemas) console.error(problema);
  console.error(
    `\n${String(problemas.length)} problema${problemas.length === 1 ? '' : 's'} en la evidencia.`,
  );
  process.exitCode = 1;
}
