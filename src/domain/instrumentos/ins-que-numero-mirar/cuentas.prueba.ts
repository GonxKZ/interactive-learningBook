import { describe, expect, it } from 'vitest';
import { archivos, cuentaDelGrupo, cuentasDe, disponible, libre, ocupada } from './cuentas.ts';
import type { Maquina } from './cuentas.ts';

const maquina = (cambios: Partial<Maquina>): Maquina => ({
  total: 1000,
  sistema: 100,
  cache: 0,
  propia: 4,
  procesos: [],
  ...cambios,
});
const tabla = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const copias = (cuantas: number): Maquina['procesos'] =>
  Array.from({ length: cuantas }, (_, n) => ({ n: n + 1, trozos: tabla }));

describe('las tres cuentas de un proceso', () => {
  it('con cuatro copias, los 100 MiB compartidos salen a 25 por cabeza', () => {
    expect(cuentasDe(maquina({ procesos: copias(4) }), 1)).toEqual({
      residente: 104,
      proporcional: 29,
      unica: 4,
    });
  });

  it('una copia sola no comparte nada con nadie', () => {
    expect(cuentasDe(maquina({ procesos: copias(1) }), 1)).toEqual({
      residente: 104,
      proporcional: 104,
      unica: 104,
    });
  });

  it('reparte cada trozo entre quienes lo ven, no la tabla entera', () => {
    const procesos = [
      { n: 1, trozos: [1, 2] },
      { n: 2, trozos: [1, 3] },
      { n: 3, trozos: [1, 3] },
    ];
    expect(cuentasDe(maquina({ propia: 0, procesos }), 1)).toEqual({
      residente: 20,
      proporcional: 10 / 3 + 10,
      unica: 10,
    });
  });

  it('no tiene cuentas de un proceso que no existe', () => {
    expect(cuentasDe(maquina({}), 7)).toBeNull();
  });
});

describe('las cuentas de todos', () => {
  it('la memoria ocupada cuenta cada trozo una vez', () => {
    expect(ocupada(maquina({ procesos: copias(4) }))).toBe(116);
    expect(ocupada(maquina({}))).toBe(0);
  });

  it('la caché quita memoria libre y no quita memoria disponible', () => {
    const leida = maquina({ procesos: copias(1), cache: 300 });
    expect([libre(leida), disponible(leida)]).toEqual([496, 796]);
  });

  it('la cuenta del grupo suma los programas y los archivos que han leído', () => {
    const leida = maquina({ procesos: copias(2), cache: 300 });
    expect(archivos(leida)).toBe(300);
    expect(cuentaDelGrupo(leida)).toBe(408);
  });
});
