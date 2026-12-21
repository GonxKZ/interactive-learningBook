import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const raizDelRepositorio = fileURLToPath(new URL('../..', import.meta.url));
const carpeta = mkdtempSync(join(tmpdir(), 'prosa-orden-'));
afterAll(() => {
  rmSync(carpeta, { recursive: true, force: true });
});

function prosa(...argumentos: string[]): { readonly salida: string; readonly codigo: number | null } {
  const proceso = spawnSync(process.execPath, ['herramientas/prosa/revisar.ts', ...argumentos], {
    cwd: raizDelRepositorio,
    encoding: 'utf8',
  });
  return { salida: proceso.stdout, codigo: proceso.status };
}

describe('pnpm prosa como proceso', () => {
  it('escribe los hallazgos y termina con código 1 si hay errores', () => {
    const capitulo = join(carpeta, 'capitulo.mdx');
    writeFileSync(capitulo, 'Cabe destacar que la caché ayuda.\n');
    const { salida, codigo } = prosa(capitulo);
    expect(codigo).toBe(1);
    expect(salida).toContain('error  cubrirse');
  });

  it('con --json escribe un JSON y termina con código 0 si solo hay avisos', () => {
    const capitulo = join(carpeta, 'avisos.mdx');
    writeFileSync(capitulo, 'Es rápido, seguro y fiable.\n');
    const { salida, codigo } = prosa('--json', capitulo);
    expect(codigo).toBe(0);
    expect(JSON.parse(salida)).toMatchObject({ errores: 0, avisos: 1 });
  });
});
