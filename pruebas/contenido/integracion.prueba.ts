/** Lo que la construcción y el servidor de desarrollo preguntan antes de seguir: si el libro está entero. */
import { mkdir, mkdtemp, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { comprobarElLibro } from '../../integraciones/contenido.ts';

// Cada prueba arranca un proceso que lee la biblioteca entera; en una máquina ocupada tarda.
vi.setConfig({ testTimeout: 60_000 });

const PROYECTO = fileURLToPath(new URL('../../', import.meta.url));

/** Un libro sin nada escrito, con la biblioteca de verdad. Las obras añadidas piden capítulos que este no tiene. */
let libro: string;
beforeEach(async () => {
  libro = await mkdtemp(join(tmpdir(), 'integracion-'));
  await mkdir(join(libro, 'contenido/v1'), { recursive: true });
  await mkdir(join(libro, 'datos'));
  for (const uno of await readdir(join(PROYECTO, 'datos')))
    if (uno !== 'anadidas') await symlink(join(PROYECTO, 'datos', uno), join(libro, 'datos', uno));
});
afterEach(() => rm(libro, { recursive: true, force: true }));

test('un libro sin hilos sueltos se construye', async () => {
  const { bien, texto } = await comprobarElLibro(PROYECTO, libro);
  expect(texto).toContain('✓ Ningún hilo suelto');
  expect(bien).toBe(true);
});

test('con uno solo se detiene, y dice dónde está', async () => {
  await writeFile(join(libro, 'contenido/v1/cache.mdx'), '## Uno\n\nNo está en el plan.\n');
  const { bien, texto } = await comprobarElLibro(PROYECTO, libro);
  expect(bien).toBe(false);
  expect(texto).toContain('contenido/v1/cache.mdx\n  Tiene texto pero no figura en el plan');
});

test('el libro de verdad no tiene ningún hilo suelto', async () => {
  const { bien, texto } = await comprobarElLibro(PROYECTO);
  expect(bien, texto).toBe(true);
});
