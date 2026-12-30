import { describe, expect, it } from 'vitest';
import type { Configuracion, Llamada } from '#dominio/instrumentos/ins-caminos-de-salida/estado.ts';
import { motor } from '#dominio/instrumentos/ins-caminos-de-salida/motor.ts';
import { caminoDe, filasDe } from './camino.ts';

/** El estado en el que acaba de fallar esa llamada. */
function alFallar(version: Configuracion['version'], falla: Llamada, conAviso = true) {
  let estado = motor.iniciar({ version, conAviso, falla });
  while (estado.salePor === null) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

describe('las filas de la función', () => {
  it('son las llamadas, el rótulo de la limpieza, las tres limpiezas y la salida', () => {
    const { deLlamada, rotulo, deLimpieza, salida } = filasDe({
      version: 'goto',
      conAviso: true,
      falla: null,
    });
    expect([deLlamada('cerrojo'), deLlamada('sincronizar')]).toEqual([1, 6]);
    expect([rotulo, deLimpieza('archivo'), deLimpieza('cerrojo'), salida]).toEqual([7, 8, 10, 11]);
  });
});

describe('el camino de salida', () => {
  it('con etiquetas y con objetos lleva a la primera limpieza que hace falta', () => {
    for (const version of ['goto', 'objetos'] as const) {
      expect(caminoDe(alFallar(version, 'cerrojo')), version).toEqual({
        desde: 1,
        hasta: 11,
        deGolpe: false,
      });
      expect(caminoDe(alFallar(version, 'bufer')), version).toEqual({ desde: 2, hasta: 10, deGolpe: false });
      expect(caminoDe(alFallar(version, 'sincronizar')), version).toEqual({
        desde: 6,
        hasta: 8,
        deGolpe: false,
      });
    }
  });

  it('una excepción sale de golpe si no hay objetos', () => {
    expect(caminoDe(alFallar('goto', 'avisar'))).toEqual({ desde: 4, hasta: 11, deGolpe: true });
    expect(caminoDe(alFallar('objetos', 'avisar'))).toEqual({ desde: 4, hasta: 8, deGolpe: false });
  });

  it('con un `return` en cada sitio no pasa por ninguna limpieza', () => {
    expect(caminoDe(alFallar('returns', 'escribir'))).toEqual({ desde: 5, hasta: 11, deGolpe: false });
  });

  it('si todo va bien no hay que saltar', () => {
    const inicio = motor.iniciar({ version: 'goto', conAviso: false, falla: null });
    expect(caminoDe(inicio)).toBeNull();
    expect(caminoDe({ ...inicio, salePor: 'final' })).toBeNull();
  });
});
