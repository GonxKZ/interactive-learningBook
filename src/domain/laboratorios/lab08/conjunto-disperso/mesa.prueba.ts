/** El contrato lo comprueba `pruebas/laboratorio`; aquí está lo que se lee en la mesa. */
import { describe, expect, it } from 'vitest';
import {
  guionDeEnsayos,
  guionDeMesa,
  guionDeOtrosFinales,
  guionDePiezas,
  idsQueSobran,
} from '../comun/_pruebas/guion.ts';
import { ensayos } from './_pruebas/ensayos.ts';
import { mesaDelConjunto } from './mesa.ts';

describe('lo que se lee en la mesa', () => {
  it('es lo que dice su guion', async () => {
    await expect(guionDeMesa(mesaDelConjunto)).toMatchFileSnapshot('_pruebas/guion.txt');
  });

  it('cada pieza cuenta cómo está', async () => {
    await expect(guionDePiezas(mesaDelConjunto)).toMatchFileSnapshot('_pruebas/piezas.txt');
  });

  it('las operaciones que no salen en ninguna escena también se cuentan', async () => {
    await expect(guionDeEnsayos(mesaDelConjunto, ensayos)).toMatchFileSnapshot('_pruebas/ensayos.txt');
  });

  it('las respuestas cambian si las historias acaban de otra manera', async () => {
    await expect(guionDeOtrosFinales(mesaDelConjunto)).toMatchFileSnapshot('_pruebas/otros-finales.txt');
  });

  it('solo existen las piezas que se enseñan', () => {
    expect(idsQueSobran(mesaDelConjunto)).toEqual([]);
  });
});
