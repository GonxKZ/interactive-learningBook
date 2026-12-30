/** Lo que la construcción y el servidor de desarrollo preguntan antes de seguir: si el libro está entero. */
import { cp, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { comprobarElLibro } from '../../integraciones/contenido.ts';
import { abrirBanco } from '../editorial/banco.ts';

// Cada prueba arranca un proceso que lee la biblioteca entera; en una máquina ocupada tarda.
vi.setConfig({ testTimeout: 240_000 });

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

test('un hito que no tiene página se dice aquí, y no al construir', async () => {
  await cp(join(PROYECTO, 'pruebas/contenido/limpio/contenido'), join(libro, 'contenido'), {
    recursive: true,
  });
  const capitulo = join(libro, 'contenido/v1/ambito.mdx');
  const hito = '<Hito id="ms-2026-atlas-origin-synthesis">unos apuntes</Hito>';
  await writeFile(capitulo, `${await readFile(capitulo, 'utf8')}\nSale de ${hito}.\n`);
  const { texto } = await comprobarElLibro(PROYECTO, libro);
  expect(texto).toContain('no hay ningún hito «ms-2026-atlas-origin-synthesis»');
});

test('un servidor que no vigila archivos no comprueba el libro, que nadie va a leer el aviso', async () => {
  const banco = await abrirBanco();
  try {
    await new Promise((listo) => setTimeout(listo, 1500));
    expect(process.getActiveResourcesInfo()).not.toContain('ProcessWrap');
  } finally {
    await banco.cerrar();
  }
});
