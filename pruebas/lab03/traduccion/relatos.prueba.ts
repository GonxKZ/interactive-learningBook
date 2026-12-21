/** Los textos de la mesa, de corrido y tal como los oye el lector. Se guardan en `relatos/`. */
import { describe, expect, it } from 'vitest';
import { mesaDeTraduccion } from '#dominio/laboratorios/lab03/traduccion/mesa.ts';
import { contarEscena } from '../relato.ts';

describe('las escenas', () => {
  it.each(mesaDeTraduccion.escenarios.map((escena) => [escena.id, escena] as const))(
    '%s',
    async (id, escena) => {
      await expect(contarEscena(mesaDeTraduccion, escena)).toMatchFileSnapshot(`relatos/${id}.txt`);
    },
  );
});
