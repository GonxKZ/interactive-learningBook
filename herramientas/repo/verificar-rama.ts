/**
 * Comprueba el nombre de una rama.
 *
 *   node herramientas/repo/verificar-rama.ts <rama>     (sin argumento: la rama actual)
 */
import { execFileSync } from 'node:child_process';
import { defectosDeRama } from './reglas-rama.ts';

const rama =
  process.argv[2] ?? execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim();
const defectos = defectosDeRama(rama);

if (defectos.length > 0) {
  console.error(`✗ La rama «${rama}» ${defectos.join('; ')}`);
  process.exit(1);
}
console.log(`✓ Nombre de rama correcto: ${rama}`);
