/**
 * El encargo pide que la comprobación lea doscientos capítulos de siete mil palabras, desde cero, en menos
 * de diez segundos. El tiempo solo se mide cuando se pide con CONTENIDO_MEDIDAS=<archivo> y la máquina en
 * reposo: en una ocupada mide lo que hacen los demás.
 */
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { comprobarElLibro } from '../../integraciones/contenido.ts';

const PROYECTO = fileURLToPath(new URL('../../', import.meta.url));
const CAPITULOS = 200;
const PALABRAS = 7000;
const LIMITE_MS = 10_000;

const archivoDeMedidas = process.env['CONTENIDO_MEDIDAS'];

test.skipIf(archivoDeMedidas === undefined)(
  'doscientos capítulos de siete mil palabras, en menos de diez segundos',
  async () => {
    // Un capítulo de verdad, con todas sus marcas. Pasa de las siete mil palabras.
    const texto = await readFile(join(PROYECTO, 'contenido/v2/nucleo-y-privilegios.mdx'), 'utf8');
    const palabras = texto.split(/\s+/u).length;
    expect(palabras).toBeGreaterThan(PALABRAS);
    const libro = await mkdtemp(join(tmpdir(), 'medidas-'));
    try {
      await symlink(join(PROYECTO, 'datos'), join(libro, 'datos'));
      for (let n = 0; n < CAPITULOS; n++) {
        const carpeta = join(libro, `contenido/v${String((n % 8) + 1)}`);
        await mkdir(carpeta, { recursive: true });
        await writeFile(join(carpeta, `capitulo-${String(n)}.mdx`), texto);
      }
      const inicio = performance.now();
      const { texto: informe } = await comprobarElLibro(PROYECTO, libro);
      const ms = Math.round(performance.now() - inicio);
      expect(informe).toContain(`Capítulos con texto: ${String(CAPITULOS)}`);
      expect(informe).not.toContain('no se puede leer');
      const medidas = { capitulos: CAPITULOS, palabras, procesadores: availableParallelism(), ms };
      if (archivoDeMedidas !== undefined) await writeFile(archivoDeMedidas, `${JSON.stringify(medidas)}\n`);
      process.stdout.write(`${JSON.stringify(medidas)}\n`);
      expect(ms).toBeLessThan(LIMITE_MS);
    } finally {
      await rm(libro, { recursive: true, force: true });
    }
  },
  120_000,
);
