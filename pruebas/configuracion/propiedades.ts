/**
 * Semilla de las pruebas de propiedades.
 *
 * En el uso normal cada ejecución explora casos nuevos y, si algo falla, fast-check imprime la
 * semilla que lo reproduce. Bajo mutation testing la semilla se fija: `@fast-check/vitest` la escribe
 * en el nombre de la prueba y Stryker elige por nombre qué pruebas ejecutar contra cada mutante, así
 * que con semillas cambiantes las propiedades no se ejecutarían nunca y los mutantes sobrevivirían.
 * Tampoco se busca allí el caso más pequeño que falla: el mutante ya está detectado.
 *
 * Para repetir un fallo concreto: SEMILLA=12345 pnpm pruebas
 */
import fc from 'fast-check';

const SEMILLA_DE_MUTACION = 20_261_216;
const solicitada = Number.parseInt(process.env['SEMILLA'] ?? '', 10);

if (Number.isSafeInteger(solicitada)) fc.configureGlobal({ seed: solicitada });
else if (process.env['STRYKER_MUTATOR_WORKER'] !== undefined)
  fc.configureGlobal({ seed: SEMILLA_DE_MUTACION, endOnFailure: true });
