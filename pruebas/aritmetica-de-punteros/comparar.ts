/**
 * Compara el instrumento de aritmética de punteros con GCC y Clang, y guarda lo que han dicho.
 *
 *   node pruebas/aritmetica-de-punteros/comparar.ts --hasta 2000
 *
 * `comparacion.prueba.ts` vuelve a ejecutar el motor con las mismas semillas y exige que siga de acuerdo
 * con lo guardado, sin necesidad de compiladores. En `evidencias/comparacion.jsonl` hay una línea por caso
 * con la semilla, lo que da GCC y lo que da Clang, detrás de otra con las versiones.
 */
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { programaDe } from './casos.ts';

const ejecutar = promisify(execFile);
const POR_TANDA = 250;

const { values } = parseArgs({ options: { hasta: { type: 'string', default: '2000' } } });
const semillas = Array.from({ length: Number(values.hasta) }, (_, i) => i + 1);

const carpeta = await mkdtemp(join(tmpdir(), 'aritmetica-de-punteros-'));

/** Lo que da cada caso, en orden; `null` si el compilador no lo acepta como constante. */
async function preguntar(compilador: string): Promise<readonly (number | null)[]> {
  const resultados: (number | null)[] = [];
  for (let desde = 0; desde < semillas.length; desde += POR_TANDA) {
    const fuente = join(carpeta, `${compilador}.cpp`);
    const programa = join(carpeta, compilador);
    await writeFile(fuente, programaDe(semillas.slice(desde, desde + POR_TANDA)));
    await ejecutar(compilador, ['-std=c++23', '-w', fuente, '-o', programa]);
    const { stdout } = await ejecutar(programa);
    for (const linea of stdout.trim().split('\n')) {
      const [, valor = 'no'] = linea.split(' ');
      resultados.push(valor === 'no' ? null : Number(valor));
    }
  }
  return resultados;
}

const version = async (compilador: string): Promise<string> =>
  (await ejecutar(compilador, ['--version'])).stdout.split('\n')[0] ?? compilador;

try {
  const [gcc, clang] = await Promise.all([preguntar('g++'), preguntar('clang++')]);
  const compiladores = { gcc: await version('g++'), clang: await version('clang++') };
  const lineas = [
    { ...compiladores, orden: '-std=c++23, cada caso como expresión constante' },
    ...semillas.map((semilla, lugar) => [semilla, gcc[lugar] ?? null, clang[lugar] ?? null]),
  ];
  await writeFile(
    join(import.meta.dirname, 'evidencias', 'comparacion.jsonl'),
    `${lineas.map((linea) => JSON.stringify(linea)).join('\n')}\n`,
  );
  process.stdout.write(`${semillas.length} casos guardados\n`);
} finally {
  await rm(carpeta, { recursive: true, force: true });
}
