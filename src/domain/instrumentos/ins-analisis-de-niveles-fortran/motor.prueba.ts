import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import {
  calcular,
  escribirDefinicion,
  esFormula,
  leerEntera,
  limpiar,
  noSeGuardan,
  trocear,
} from './niveles.ts';

const trozosDe = (formula: string) => trocear(formula) ?? [];
const escritas = (definiciones: ReturnType<typeof leerEntera>) =>
  definiciones.map((definicion) => `u${definicion.u} = ${escribirDefinicion(definicion)}`);

describe('la fórmula del artículo', () => {
  const leida = leerEntera(trozosDe('A + B**C*(E+F)'));

  it('da las diez cantidades de la p. 193, en el mismo orden', () => {
    expect(escritas(leida)).toEqual([
      'u0 = + u1 + u3',
      'u1 = * u2',
      'u2 = ** A',
      'u3 = * u4 * u5',
      'u4 = ** B ** C',
      'u5 = + u6 + u8',
      'u6 = * u7',
      'u7 = ** E',
      'u8 = * u9',
      'u9 = ** F',
    ]);
  });

  it('y las cuatro que quedan', () => {
    const limpias = limpiar(leida);
    expect(escritas(limpias)).toEqual(['u0 = + A + u3', 'u3 = * u4 * u5', 'u4 = ** B ** C', 'u5 = + E + F']);
    expect(noSeGuardan(limpias)).toEqual([3]);
    expect(calcular(limpias, { A: 1, B: 2, C: 3, E: 4, F: 5 })).toBe(73);
  });

  it('se cuenta paso a paso', () => {
    let estado = motor.iniciar({ formula: 'A + B**C*(E+F)' });
    const textos: string[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      const paso = motor.reducir(estado, accion);
      textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
      estado = paso.estado;
    }
    expect(textos).toHaveLength(17);
    expect(textos[0]).toBe('Lee `A`. Se abren 2 paréntesis, y con ellos u1 y u2.');
    expect(textos[1]).toBe('Lee `+`.');
    expect(textos[6]).toBe('Lee `(`. Se abre un paréntesis, y con él u5.');
    expect(textos[11]).toBe('La cantidad u9 no combina nada. Donde ponía u9 se pone `F`.');
    expect(textos.at(-1)).toBe(
      'La cantidad u1 no combina nada. Donde ponía u1 se pone `A`. Ya no sobra ninguna.',
    );
  });
});

describe('otras fórmulas', () => {
  it.each([
    ['A', ['u0 = + A'], []],
    ['A - B - C', ['u0 = + A - B - C'], []],
    ['A - B*C', ['u0 = + A - u3', 'u3 = * B * C'], []],
    ['(A + B)**2', ['u0 = ** u3 ** 2', 'u3 = + A + B'], []],
    ['A * B', ['u0 = * A * B'], []],
    ['A * (B - C)', ['u0 = * A * u3', 'u3 = + B - C'], []],
    ['A*B + C*D + E*F', ['u0 = + u1 + u4 + u7', 'u1 = * A * B', 'u4 = * C * D', 'u7 = * E * F'], [1]],
  ])('%s', (formula, lineas, sinGuardar) => {
    const limpias = limpiar(leerEntera(trozosDe(formula)));
    expect(escritas(limpias)).toEqual(lineas);
    expect(noSeGuardan(limpias)).toEqual(sinGuardar);
  });

  it('lo que no es una fórmula no se analiza', () => {
    for (const mala of ['A +', '(A', 'A)', 'A B', 'a + b', '', '* A', 'A + ()'])
      expect([mala, esFormula(trocear(mala) ?? [])]).toEqual([mala, false]);
    const estado = motor.iniciar({ formula: 'A +' });
    expect(motor.siguiente(estado)).toBeNull();
    expect(motor.reducir(estado, { tipo: 'sigue' }).sucesos).toEqual([{ tipo: 'no-es-formula' }]);
  });
});
