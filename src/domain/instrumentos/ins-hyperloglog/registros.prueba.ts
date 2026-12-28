import { describe, expect, it } from 'vitest';
import { errorTipico, estimar, hashDe, juntar, leer, pasan, vacios } from './registros.ts';

const VACIOS = vacios(4);
const numeros = (cuantos: number, desde = 0): readonly number[] =>
  Array.from({ length: cuantos }, (_, i) => desde + i);

describe('leer un hash', () => {
  it('los primeros bits dicen el registro, y después se cuentan los ceros', () => {
    expect(leer(0b1010_0000_1000_0000_0000_0000_0000_0000, 4)).toEqual({ registro: 10, ceros: 4 });
    expect(leer(0b1010_0000_1000_0000_0000_0000_0000_0000, 6)).toEqual({ registro: 40, ceros: 2 });
    expect(leer(0b0000_1111_1111_1111_1111_1111_1111_1111, 4)).toEqual({ registro: 0, ceros: 0 });
  });

  it('si no queda ningún uno, son todos los que hay', () => {
    expect(leer(0b1111_0000_0000_0000_0000_0000_0000_0000, 4)).toEqual({ registro: 15, ceros: 28 });
  });

  it('cada visitante tiene siempre el mismo, de 32 bits', () => {
    expect(hashDe(7)).toBe(hashDe(7));
    for (const quien of numeros(200)) {
      expect(hashDe(quien)).toBeGreaterThanOrEqual(0);
      expect(hashDe(quien)).toBeLessThan(2 ** 32);
    }
  });
});

describe('los registros', () => {
  it('guardan uno más que la racha más larga de cada uno', () => {
    const { registro, ceros } = leer(hashDe(5), 4);
    const uno = pasan(VACIOS, [5]);
    expect(uno[registro]).toBe(ceros + 1);
    expect(uno.filter((apunta) => apunta > 0)).toHaveLength(1);
  });

  it('no cambian al volver los mismos, ni según el orden', () => {
    const todos = pasan(VACIOS, numeros(500));
    expect(pasan(todos, numeros(500))).toEqual(todos);
    expect(pasan(VACIOS, numeros(500).toReversed())).toEqual(todos);
  });

  it('juntar dos con el mayor de cada uno da lo mismo que verlos a todos', () => {
    const [unos, otros] = [pasan(VACIOS, numeros(300)), pasan(VACIOS, numeros(300, 200))];
    expect(juntar(unos, otros)).toEqual(pasan(VACIOS, numeros(500)));
  });
});

describe('la estimación', () => {
  it('con ninguno es cero, y con pocos cuenta los vacíos', () => {
    expect(estimar(VACIOS)).toBe(0);
    expect(estimar(VACIOS.with(3, 1).with(9, 2))).toBeCloseTo(16 * Math.log(16 / 14), 10);
  });

  it('usa la media armónica, y una racha de suerte apenas la mueve', () => {
    const iguales = VACIOS.map(() => 10);
    expect(estimar(iguales)).toBeCloseTo(0.673 * 16 * 1024, 6);
    expect(estimar(iguales.with(0, 25)) / estimar(iguales)).toBeCloseTo(16 / 15, 3);
  });

  it.each([
    { bits: 4, tipico: 0.2765 },
    { bits: 6, tipico: 0.13175 },
  ])('con 2^$bits registros se equivoca más o menos lo que dice la fórmula', ({ bits, tipico }) => {
    const errores = numeros(150).map(
      (grupo) => estimar(pasan(vacios(bits), numeros(2000, grupo * 1_000_003))) / 2000 - 1,
    );
    const medido = Math.sqrt(errores.reduce((suma, error) => suma + error ** 2, 0) / errores.length);
    expect(errorTipico(2 ** bits)).toBeCloseTo(tipico, 10);
    expect(medido / tipico).toBeGreaterThan(0.8);
    expect(medido / tipico).toBeLessThan(1.25);
  });
});
