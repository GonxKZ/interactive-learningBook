import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { mesaDeLosBytes } from '#dominio/instrumentos/ins-bytes-de-un-valor/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-bytes-de-un-valor/instrumento.ts';
import { papelDelBit, TIPOS } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';
import type { IdTipo } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';
import { parejaAbierta, parejas, rotulosDeLosBytes, tramosDelByte } from './comparacion.ts';

const { motor, escenarios } = mesaDeLosBytes;

/** Una escena después de comparar tantas parejas, y de lo que haga el lector. */
function tras(escena: string, comparadas: number, ...acciones: readonly Accion[]) {
  const configuracion = escenarios.find(({ id }) => id === escena)?.configuracion;
  if (configuracion === undefined) throw new Error(`No hay ninguna escena «${escena}»`);
  const inicio = motor.reducir(motor.iniciar(configuracion), { tipo: 'leer-como', como: configuracion.tipo });
  const pasos = [...Array.from({ length: comparadas }, (): Accion => ({ tipo: 'comparar' })), ...acciones];
  return pasos.reduce((anterior, accion) => motor.reducir(anterior.estado, accion), inicio);
}
const signos = (escena: string, comparadas: number): string =>
  parejas(tras(escena, comparadas).estado)
    .map(({ dice, seMira }) => (seMira ? `[${dice}]` : dice === '' ? '.' : dice))
    .join('');

describe('lo que ha mirado `memcmp`', () => {
  it('va pareja a pareja, y se para en la primera que no coincide', () => {
    expect(signos('dos-ceros', 0)).toBe('[].......');
    expect(signos('dos-ceros', 3)).toBe('===[]....');
    expect(signos('dos-ceros', 8)).toBe('=======[<]');
    expect(signos('cual-es-mayor', 1)).toBe('[>]...');
    expect(signos('nan-y-su-copia', 8)).toBe('=======[=]');
  });

  it('solo hay parejas en los bytes que son del tipo', () => {
    for (const tipo of ['bool', 'int', 'double'] as const) {
      const { estado } = tras('otro-tipo', 0, { tipo: 'leer-como', como: tipo });
      expect(parejas(estado)).toHaveLength(TIPOS[tipo].mide);
    }
  });
});

describe('la pareja que se ve bit a bit', () => {
  it('es la que mira `memcmp`', () => {
    for (const [comparadas, cual] of [
      [0, 0],
      [3, 3],
      [8, 7],
    ] as const) {
      const { estado, sucesos } = tras('dos-ceros', comparadas);
      expect(parejaAbierta(estado, sucesos)).toBe(cual);
    }
  });

  it('o la que acaba de tocar el lector, aunque la comparación vuelva a empezar', () => {
    const { estado, sucesos } = tras('dos-ceros', 8, { tipo: 'cambiar-bit', objeto: 'b', byte: 7, bit: 7 });
    expect(estado.mirados).toBe(0);
    expect(parejaAbierta(estado, sucesos)).toBe(7);
  });
});

describe('para qué sirve cada trozo', () => {
  const enBreve = (tipo: IdTipo, byte: number): string =>
    tramosDelByte(tipo, byte)
      .map(({ papel, cuantos }) => `${papel} ${cuantos}`)
      .join(', ');

  it('de un byte, de izquierda a derecha', () => {
    expect(enBreve('double', 7)).toBe('signo 1, exponente 7');
    expect(enBreve('double', 6)).toBe('exponente 4, fraccion 4');
    expect(enBreve('float', 2)).toBe('exponente 1, fraccion 7');
    expect(enBreve('int', 3)).toBe('signo 1, valor 7');
    expect(enBreve('bool', 0)).toBe('relleno 7, valor 1');
    expect(enBreve('particula', 2)).toBe('relleno 8');
  });

  it('suma siempre ocho bits, y cada uno es lo que dice el tipo', () => {
    fc.assert(
      fc.property(fc.constantFrom(...mesaDeTipos), fc.nat({ max: 7 }), (tipo, byte) => {
        const papeles = tramosDelByte(tipo, byte).flatMap(({ papel, cuantos }) =>
          Array.from({ length: cuantos }, () => papel),
        );
        expect(papeles).toEqual([7, 6, 5, 4, 3, 2, 1, 0].map((bit) => papelDelBit(tipo, byte, bit)));
      }),
    );
  });

  it('de los bytes, en una `struct` se dice de qué miembro son', () => {
    expect(rotulosDeLosBytes('particula')).toEqual([
      { texto: 'color', desde: 0, cuantos: 1 },
      { texto: 'relleno', desde: 1, cuantos: 3 },
      { texto: 'x', desde: 4, cuantos: 4 },
    ]);
    expect(rotulosDeLosBytes('int').map(({ texto }) => texto)).toEqual(['0', '1', '2', '3']);
  });
});

const mesaDeTipos: readonly IdTipo[] = ['bool', 'unsigned-char', 'int', 'float', 'double', 'particula'];
