/** La orden de verdad, ejecutada como la ejecuta quien la usa. */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { RAIZ } from './archivos.ts';

function comprobar(biblioteca: string): { readonly estado: number | null; readonly salida: string } {
  const { status, stdout, stderr } = spawnSync(process.execPath, ['herramientas/ortografia/comprobar.ts'], {
    cwd: RAIZ,
    encoding: 'utf8',
    env: { ...process.env, BIBLIOTECA_RAIZ: biblioteca },
  });
  return { estado: status, salida: stdout + stderr };
}

describe('node herramientas/ortografia/comprobar.ts', () => {
  it('sin la biblioteca dice lo que el sello descubre y lo que no', () => {
    const { estado, salida } = comprobar('/no/existe');
    expect(estado).toBe(0);
    expect(salida).toMatch(/^✓ \d+ textos corregidos, en \d+ elementos\. Coinciden con el sello\.$/mu);
    expect(salida).toContain(
      '\n  Sin la biblioteca no se comparan con el grafo original. El sello descubre un carácter cambiado ' +
        'por descuido, pero no que se ponga o se quite una tilde, una eñe o una diéresis, ni un cambio hecho ' +
        'a propósito con el sello rehecho. Antes de fusionar, repite la comprobación con la biblioteca en disco.\n',
    );
  });

  it('si la biblioteca tiene el catálogo pero no el grafo, dice qué archivo falta y no muestra una traza', () => {
    // Una carpeta de prueba con un CATALOGO_MAESTRO.json vacío y nada más.
    const biblioteca = path.join(import.meta.dirname, '_pruebas', 'biblioteca-sin-grafo');
    const { estado, salida } = comprobar(biblioteca);
    expect(estado).toBe(1);
    expect(salida).toBe(
      `✗ En la biblioteca (${biblioteca}) está CATALOGO_MAESTRO.json, pero falta ` +
        'GRAFO_RELACIONAL_Y_CRONOLOGIA.json.\n',
    );
  });
});
