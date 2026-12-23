/**
 * La evidencia del repositorio está al día. Es la misma comprobación que «pnpm evidencia:comprobar»:
 * así la integración continua, que no tiene compiladores, la hace al pasar las pruebas.
 */
import { describe, expect, it } from 'vitest';
import { revisarEjemplos } from '#infra/evidencia/carpetas.ts';
import { revisarEjecuciones } from '#infra/evidencia/ejecuciones.ts';
import { revisarMediciones } from '#infra/evidencia/mediciones.ts';
import { revisarRayosX } from '#infra/evidencia/rayosx.ts';

describe('la evidencia del repositorio', () => {
  it('cada resultado es de las fuentes de hoy, cumple su manifiesto y no delata la máquina', async () => {
    expect(await revisarEjemplos(process.cwd())).toEqual([]);
  });

  it('cada ejecución grabada es de las fuentes de hoy y sus comentarios se llegan a ver', async () => {
    expect(await revisarEjecuciones(process.cwd())).toEqual([]);
  });

  it('cada medición es de las fuentes de hoy y no tiene un número que su programa no escribiera', async () => {
    expect(await revisarMediciones(process.cwd())).toEqual([]);
  });

  it('los manifiestos de los rayos X están bien escritos y señalan código que existe', async () => {
    expect(await revisarRayosX(process.cwd())).toEqual([]);
  });
});
