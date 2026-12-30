import { describe, expect, it } from 'vitest';
import type { Configuracion } from '#dominio/instrumentos/ins-vida-del-temporal/estado.ts';
import { barrasDe } from './barras.ts';

const tras = (configuracion: Configuracion, pasados: number) => barrasDe({ ...configuracion, pasados });
const FUNCION: Configuracion = { forma: 'funcion', edicion: 'cpp23' };
const LLAVES: Configuracion = { forma: 'llaves', edicion: 'cpp23' };

describe('las dos barras', () => {
  it('antes de empezar no hay ninguna', () => {
    expect(tras(LLAVES, 0)).toEqual({ faro: null, f: null, cuelga: null });
  });

  it('crecen con el tiempo, y cada una se cierra cuando acaba lo suyo', () => {
    expect(tras(LLAVES, 1)).toEqual({ faro: { desde: 0, hasta: 0, cerrada: false }, f: null, cuelga: null });
    expect(tras(LLAVES, 4)).toEqual({
      faro: { desde: 0, hasta: 3, cerrada: false },
      f: { desde: 1, hasta: 3, cerrada: false },
      cuelga: null,
    });
    expect(tras(LLAVES, 5)).toEqual({
      faro: { desde: 0, hasta: 4, cerrada: true },
      f: { desde: 1, hasta: 4, cerrada: true },
      cuelga: null,
    });
  });

  it('si el faro se apaga antes, lo que queda de `f` cuelga desde ese momento', () => {
    expect(tras(FUNCION, 2).cuelga).toBeNull();
    expect(tras(FUNCION, 3)).toMatchObject({
      faro: { desde: 0, hasta: 2, cerrada: true },
      cuelga: { desde: 2, hasta: 2, cerrada: false },
    });
    expect(tras(FUNCION, 5)).toMatchObject({
      faro: { hasta: 2 },
      f: { desde: 1, hasta: 4, cerrada: true },
      cuelga: { desde: 2, hasta: 4, cerrada: true },
    });
  });

  it('si `f` es el propio faro, las dos son la misma', () => {
    const { faro, f, cuelga } = tras({ forma: 'valor', edicion: 'cpp23' }, 1);
    expect(f).toEqual({ desde: 0, hasta: 0, cerrada: false });
    expect(f).toEqual(faro);
    expect(cuelga).toBeNull();
  });

  it('sin nada que declarar solo está la del faro', () => {
    expect(tras({ forma: 'suelto', edicion: 'cpp23' }, 3)).toEqual({
      faro: { desde: 0, hasta: 1, cerrada: true },
      f: null,
      cuelga: null,
    });
  });
});
