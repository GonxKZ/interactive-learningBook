/**
 * La evidencia del repositorio está al día. Es la misma comprobación que «pnpm evidencia:comprobar»:
 * así la integración continua, que no tiene compiladores, la hace al pasar las pruebas.
 */
import { describe, expect, it } from 'vitest';
import { revisarEjemplos } from '#infra/evidencia/carpetas.ts';

describe('la evidencia del repositorio', () => {
  it('cada resultado es de las fuentes de hoy, cumple su manifiesto y no delata la máquina', async () => {
    expect(await revisarEjemplos(process.cwd())).toEqual([]);
  });
});
