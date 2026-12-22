import { expect, it } from 'vitest';
import { analizar } from './analisis.ts';
import * as PROGRAMAS from './programas.ts';

it('los programas de ejemplo son los que se han revisado y no tienen errores', async () => {
  const escritos = Object.entries(PROGRAMAS).map(([nombre, fuente]) => {
    expect(analizar(fuente).errores).toEqual([]);
    return `### ${nombre}\n\n${fuente}`;
  });
  await expect(escritos.join('\n')).toMatchFileSnapshot('_pruebas/programas.txt');
});
