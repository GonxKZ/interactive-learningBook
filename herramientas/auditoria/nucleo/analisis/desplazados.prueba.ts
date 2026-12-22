import { describe, expect, it } from 'vitest';
import { caja } from '../_pruebas/fabrica.ts';
import { loQueAsoma } from './desplazados.ts';

const pagina = { elemento: 1, caja: caja(0, 0, 100, 100) };
const lista = { elemento: 2, caja: caja(0, 50, 100, 20) };
const en = (...desplazables: readonly (typeof lista)[]) => ({ desplazables });

describe('lo que asoma de una caja', () => {
  it('es la caja entera si nada se desplaza', () => {
    expect(loQueAsoma(caja(0, 0, 10, 10), en(), en())).toEqual(caja(0, 0, 10, 10));
  });

  it('desde fuera es solo lo que deja ver el contenedor', () => {
    expect(loQueAsoma(caja(0, 40, 10, 20), en(lista), en())).toEqual(caja(0, 50, 10, 10));
    expect(loQueAsoma(caja(0, 0, 10, 20), en(lista), en())).toBeNull();
  });

  it('desde dentro del mismo contenedor es la caja entera, se vea o no', () => {
    expect(loQueAsoma(caja(0, 0, 10, 20), en(lista), en(lista))).toEqual(caja(0, 0, 10, 20));
  });

  it('con dos contenedores, uno dentro de otro, solo recorta el que no comparten', () => {
    expect(loQueAsoma(caja(0, 40, 200, 20), en(pagina, lista), en(pagina))).toEqual(caja(0, 50, 100, 10));
    expect(loQueAsoma(caja(0, 40, 200, 20), en(pagina), en(pagina, lista))).toEqual(caja(0, 40, 200, 20));
  });
});
