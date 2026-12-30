import { describe, expect, it } from 'vitest';
import type { Estado } from '#dominio/instrumentos/ins-cancelacion/lectura.ts';
import { motor } from '#dominio/instrumentos/ins-cancelacion/motor.ts';
import { columnasDe, renglonesDe } from './renglones.ts';

function tras(pasos: number, c = '2,28', cifras = 3): Estado {
  let estado = motor.iniciar({ a: '1,22', b: '3,34', c, cifras });
  for (let dado = 0; dado < pasos; dado += 1) estado = motor.reducir(estado, { tipo: 'avanzar' }).estado;
  return estado;
}
/** Un renglón como se lee: las cifras, con el hueco de las que faltan. */
const escrito = (estado: Estado, cual: number): string =>
  (renglonesDe(estado).at(cual)?.celdas ?? []).map(({ digito }) => digito || '·').join('');

describe('la cuenta en columnas', () => {
  it('pone cada cifra debajo de las que valen lo mismo', () => {
    const estado = tras(5);
    expect(columnasDe(estado)).toEqual([1, 0, -1, -2, -3]);
    expect([0, 1, 2, 3].map((cual) => escrito(estado, cual))).toEqual(['112··', '·488·', '111··', '·0100']);
  });
  it('las columnas son las mismas desde el principio', () => {
    for (let pasos = 0; pasos <= 5; pasos += 1) expect(columnasDe(tras(pasos))).toEqual(columnasDe(tras(5)));
    expect(renglonesDe(tras(0)).map(({ hecha }) => hecha)).toEqual([false, false, false, false]);
    expect(escrito(tras(0), 0)).toBe('·····');
  });
  it('tacha las cifras que se van a anular, y solo en los dos productos', () => {
    const anuladas = renglonesDe(tras(5)).map(({ celdas }) =>
      celdas.filter(({ seAnula }) => seAnula).map(({ lugar }) => lugar),
    );
    expect(anuladas).toEqual([[1, 0], [], [1, 0], []]);
  });
  it('los ceros que nadie ha calculado van aparte', () => {
    const resta = renglonesDe(tras(5))[3];
    expect(resta?.celdas.map(({ deRelleno }) => deRelleno)).toEqual([true, true, false, true, true]);
    expect(resta?.celdas.map(({ pieza }) => pieza)).toEqual([
      null,
      null,
      'resta/lugar-menos-1',
      'resta/lugar-menos-2',
      'resta/lugar-menos-3',
    ]);
  });
  it('solo pone la coma si hay decimales, y el signo si hace falta', () => {
    expect(renglonesDe(tras(5)).every(({ conComa }) => conComa)).toBe(true);
    const grande = tras(5, '300');
    expect(renglonesDe(grande)[2]?.conComa).toBe(false);
    expect(renglonesDe(grande)[3]?.negativo).toBe(true);
    expect(renglonesDe(grande)[0]?.negativo).toBe(false);
  });
});
