/**
 * pnpm ejemplos [filtro…] [--forzar]
 *
 * Ejecuta los ejemplos cuyo resultado falta o es de otra versión, dos veces cada uno y aislados, y
 * guarda resultados.json junto a su manifiesto. Con un filtro, solo los ejemplos cuyo identificador
 * lo contiene: «pnpm ejemplos ambito-y-vida» o «pnpm ejemplos ambito-y-vida/colgante». Con
 * --forzar, también los que están al día.
 */
import { generarEjemplo } from './generar.ts';
import { repartir } from './reparto.ts';

await repartir(
  {
    nombre: { uno: 'ejemplo', varios: 'ejemplos' },
    generar: (entorno, id, forzar) => generarEjemplo(entorno, process.cwd(), id, { forzar }),
  },
  process.argv.slice(2),
);
