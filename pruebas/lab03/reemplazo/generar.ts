/**
 * Regenera el archivo de contraste de `lab03/reemplazo` ejecutando la implementación independiente
 * en Python (`referencia.py`) y guardando `resultados.json`.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const carpeta = dirname(fileURLToPath(import.meta.url));
const salida = execFileSync('python3', [resolve(carpeta, 'referencia.py')], {
  encoding: 'utf8',
  maxBuffer: 32 * 1024 * 1024,
});
writeFileSync(resolve(carpeta, 'resultados.json'), salida, 'utf8');
process.stdout.write('✓ Generado pruebas/lab03/reemplazo/resultados.json\n');
