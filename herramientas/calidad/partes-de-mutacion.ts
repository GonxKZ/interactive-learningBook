/**
 * Los números de las partes en las que se reparte la mutación, como los pide la matriz de la CI: «[1,2,3]».
 *
 *   node herramientas/calidad/partes-de-mutacion.ts HEAD^1          lo que cambia un PR
 *   node herramientas/calidad/partes-de-mutacion.ts --todo          el libro entero
 *   node herramientas/calidad/partes-de-mutacion.ts --todo abc123   lo que ha cambiado desde ese commit
 */
import { parseArgs } from 'node:util';
import { LIMITES, LIMITES_DE_TODO, mutables, mutablesDesde, pesar } from './elegir.ts';
import { repartirEnTrabajos } from './reparto.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { todo: { type: 'boolean', default: false } },
});
const [ref = ''] = positionals;
if (ref === '' && !values.todo) throw new Error('Falta la referencia con la que comparar');
const archivos = ref === '' ? mutables() : mutablesDesde(ref);
const trabajos = repartirEnTrabajos(archivos.map(pesar), values.todo ? LIMITES_DE_TODO : LIMITES);
console.log(JSON.stringify(trabajos.map((_, lugar) => lugar + 1)));
