import { readFile } from 'node:fs/promises';
import { describe, expect, test } from 'vitest';
import { CAPITULO } from './archivos.ts';

describe('CAPITULO', () => {
  test('es la misma regla con la que la construcción admite un capítulo', async () => {
    const configuracion = await readFile(new URL('../../content.config.ts', import.meta.url), 'utf8');
    expect(configuracion).toContain(`/${CAPITULO.source}/${CAPITULO.flags}`);
  });

  test.each(['v1/memoria.mdx', 'v8/c23.mdx', 'v2/x86-64.mdx'])('admite %s', (ruta) => {
    expect(CAPITULO.test(ruta)).toBe(true);
  });

  test.each([
    'v9/x.mdx',
    'v1/Mayus.mdx',
    'v1/a/b.mdx',
    'x.mdx',
    'v1/con_guion.mdx',
    'v1/-x.mdx',
    'v1/1x.mdx',
    'v1/x-.mdx',
  ])('no admite %s', (ruta) => {
    expect(CAPITULO.test(ruta)).toBe(false);
  });
});
