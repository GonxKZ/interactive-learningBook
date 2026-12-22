/**
 * Semilla de las pruebas de propiedades.
 *
 * En el uso normal cada ejecución explora casos nuevos y, si algo falla, fast-check imprime la
 * semilla que lo reproduce. Bajo mutation testing la semilla se fija: `@fast-check/vitest` la escribe
 * en el nombre de la prueba y Stryker elige por nombre qué pruebas ejecutar contra cada mutante, así
 * que con semillas cambiantes las propiedades no se ejecutarían nunca y los mutantes sobrevivirían.
 *
 * En todos los PR la semilla es esa misma: un fallo que ya estaba en `main` no puede tumbar un cambio que no
 * lo toca. Las propiedades que el PR añade o cambia se prueban aparte con muchos casos al azar, y en `main`
 * todas siguen explorando casos nuevos: ahí es donde salen los fallos escondidos.
 *
 * Para repetir un fallo concreto: SEMILLA=12345 pnpm pruebas
 * Para buscar más a fondo: CASOS=1000 pnpm pruebas src/domain/papel
 */
import fc from 'fast-check';

const SEMILLA_DE_MUTACION = 20_261_216;
const solicitada = Number.parseInt(process.env['SEMILLA'] ?? '', 10);

const casos = Number.parseInt(process.env['CASOS'] ?? '', 10);

const semilla = Number.isSafeInteger(solicitada)
  ? { seed: solicitada }
  : process.env['STRYKER_MUTATOR_WORKER'] === undefined
    ? {}
    : { seed: SEMILLA_DE_MUTACION };
fc.configureGlobal({ ...semilla, ...(casos > 0 ? { numRuns: casos } : {}) });
