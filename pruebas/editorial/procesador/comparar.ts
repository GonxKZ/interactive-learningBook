/**
 * Compila `valores.c`, lo ejecuta y compara cada línea con la que calcula el libro.
 *
 *   node pruebas/editorial/procesador/comparar.ts             guarda la huella de 2.000 casos por tipo
 *   node pruebas/editorial/procesador/comparar.ts 100000      solo compara, con tantos casos como se pida
 *
 * Necesita GCC 13 o posterior en un x86-64, por `_Float16` y `__bf16`.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esTipoDeBytes, TIPOS_DE_BYTES } from '#dominio/explicaciones/bytes/formatos.ts';
import { huella, lineas } from './casos.ts';

const CASOS_GUARDADOS = 2000;
const pedidos = process.argv[2];
const casos = pedidos === undefined ? CASOS_GUARDADOS : Number(pedidos);
const aqui = (archivo: string) => fileURLToPath(new URL(archivo, import.meta.url));
const temporal = mkdtempSync(join(tmpdir(), 'valores-'));
const huellas: Record<string, string> = {};
let distintas = 0;

try {
  const programa = join(temporal, 'valores');
  execFileSync('gcc', [
    '-O2',
    '-std=gnu2x',
    '-Wall',
    '-Wextra',
    '-Werror',
    aqui('valores.c'),
    '-o',
    programa,
  ]);
  for (const tipo of TIPOS_DE_BYTES.filter(esTipoDeBytes)) {
    const salida = execFileSync(programa, [tipo, String(casos)], {
      encoding: 'utf8',
      maxBuffer: 2 ** 32,
    });
    const delProcesador = salida.trimEnd().split('\n');
    const delLibro = lineas(tipo, casos);
    const primera = delProcesador.findIndex((linea, lugar) => linea !== delLibro[lugar]);
    if (primera !== -1 || delProcesador.length !== delLibro.length) {
      distintas += 1;
      process.stdout.write(
        `${tipo}: distinta la línea ${primera + 1}\n  procesador  ${delProcesador[primera] ?? ''}\n  libro       ${delLibro[primera] ?? ''}\n`,
      );
    } else {
      process.stdout.write(`${tipo}: ${casos} iguales\n`);
      huellas[tipo] = huella(delLibro);
    }
  }
  if (distintas === 0 && pedidos === undefined) {
    const compilador = execFileSync('gcc', ['--version'], { encoding: 'utf8' }).split('\n')[0] ?? '';
    const resultados = { compilador, arquitectura: process.arch, casos, huellas };
    writeFileSync(aqui('resultados.json'), `${JSON.stringify(resultados, null, 2)}\n`);
  }
} finally {
  rmSync(temporal, { recursive: true });
}
process.exitCode = distintas === 0 ? 0 : 1;
