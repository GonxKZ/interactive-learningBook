/** El contrato lo comprueba `pruebas/laboratorio`; aquí está lo que se lee en la mesa. */
import { describe, expect, it } from 'vitest';
import { guionDeMesa, guionDePiezas } from '../comun/_pruebas/guion.ts';
import { mesaDelConjunto } from './mesa.ts';

describe('lo que se lee en la mesa', () => {
  it('es lo que dice su guion', async () => {
    await expect(guionDeMesa(mesaDelConjunto)).toMatchFileSnapshot('_pruebas/guion.txt');
  });

  it('cada pieza cuenta cómo está', async () => {
    await expect(guionDePiezas(mesaDelConjunto)).toMatchFileSnapshot('_pruebas/piezas.txt');
  });
});
