/** Recorre los archivos versionados (o preparados) y falla si alguno no debe publicarse. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { defectosDePublicacion } from './reglas-publicacion.ts';

const { values } = parseArgs({ options: { preparados: { type: 'boolean', default: false } } });

const orden = values.preparados
  ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']
  : ['ls-files', '--cached', '--others', '--exclude-standard', '-z'];
const rutas = execFileSync('git', orden, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  .split('\0')
  .filter((ruta) => ruta !== '' && existsSync(ruta));

const BYTES_DE_SONDEO = 8000;
let fallos = 0;
for (const ruta of rutas) {
  const contenido = readFileSync(ruta);
  const binario = contenido.subarray(0, BYTES_DE_SONDEO).includes(0);
  const defectos = defectosDePublicacion({
    ruta,
    bytes: statSync(ruta).size,
    texto: binario ? null : contenido.toString('utf8'),
  });
  for (const defecto of defectos) {
    fallos += 1;
    console.error(`✗ ${ruta}: ${defecto}`);
  }
}
if (fallos > 0) {
  console.error(`\n${fallos} defecto(s). Nada de esto puede llegar a un repositorio público.`);
  process.exitCode = 1;
} else {
  console.log(`✓ ${rutas.length} archivos aptos para publicarse`);
}
