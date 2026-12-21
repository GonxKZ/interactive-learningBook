/**
 * pnpm ejemplos [filtro…] [--forzar]
 *
 * Ejecuta los ejemplos cuyo resultado falta o es de otra versión, dos veces cada uno y aislados, y
 * guarda resultados.json junto a su manifiesto. Con un filtro, solo los ejemplos cuyo identificador
 * lo contiene: «pnpm ejemplos ambito-y-vida» o «pnpm ejemplos ambito-y-vida/colgante». Con
 * --forzar, también los que están al día.
 */
import { rm } from 'node:fs/promises';
import { buscarEjemplos } from '#infra/evidencia/carpetas.ts';
import { prepararEntorno } from './aislamiento.ts';
import { generarEjemplo } from './generar.ts';

/** Ejemplos a la vez. La máquina es compartida: más no acaba antes para nadie. */
const A_LA_VEZ = 2;

const argumentos = process.argv.slice(2);
const forzar = argumentos.includes('--forzar');
const filtros = argumentos.filter((argumento) => !argumento.startsWith('--'));
const raiz = process.cwd();
const { ejemplos } = await buscarEjemplos(raiz);
const elegidos = ejemplos.filter(
  (id) => filtros.length === 0 || filtros.some((filtro) => id.includes(filtro)),
);
if (elegidos.length === 0) {
  console.error(
    filtros.length === 0
      ? 'No hay ningún ejemplo en ejemplos/.'
      : `Ningún ejemplo encaja con «${filtros.join('», «')}».`,
  );
  process.exit(1);
}

const entorno = await prepararEntorno();
let fallos = 0;
const pendientes = [...elegidos];
async function trabajar(): Promise<void> {
  for (let id = pendientes.shift(); id !== undefined; id = pendientes.shift()) {
    const inicio = performance.now();
    const desenlace = await generarEjemplo(entorno, raiz, id, { forzar });
    const segundos = ((performance.now() - inicio) / 1000).toFixed(1).replace('.', ',');
    switch (desenlace.clase) {
      case 'al-dia':
        console.log(`al día      ${id}`);
        break;
      case 'guardado':
        console.log(`${desenlace.cambios ? 'guardado ' : 'sin cambios'} ${id} (${segundos} s)`);
        break;
      case 'fallo':
        fallos += 1;
        console.error(`FALLA       ${id} (${segundos} s)`);
        for (const error of desenlace.errores) console.error(`  - ${error}`);
        break;
    }
  }
}
try {
  await Promise.all(Array.from({ length: Math.min(A_LA_VEZ, elegidos.length) }, trabajar));
} finally {
  // Los /etc del aislamiento solo sirven mientras dura esta orden.
  await rm(entorno.etc, { recursive: true, force: true });
}
if (fallos > 0) {
  console.error(`\n${String(fallos)} ejemplo${fallos === 1 ? '' : 's'} con problemas.`);
  process.exitCode = 1;
}
