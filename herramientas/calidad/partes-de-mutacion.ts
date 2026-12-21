/**
 * Los números de las partes en las que se reparte la mutación, como los pide la matriz de la CI: «[1,2,3]».
 *
 *   node herramientas/calidad/partes-de-mutacion.ts HEAD^1
 */
import { LIMITES, mutablesDesde, pesar } from './elegir.ts';
import { cuantasPartes } from './reparto.ts';

const [ref] = process.argv.slice(2);
if (ref === undefined) throw new Error('Falta la referencia con la que comparar');
const partes = cuantasPartes(mutablesDesde(ref).map(pesar), LIMITES);
console.log(JSON.stringify(Array.from({ length: partes }, (_, i) => i + 1)));
