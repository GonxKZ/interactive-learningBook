import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelAnalisisDeNiveles } from './instrumento.ts';
import { motor } from './motor.ts';
import { calcular, esFormula, leerEntera, limpiar, trocear } from './niveles.ts';

probarAccionesDelLector(mesaDelAnalisisDeNiveles, fc.constant({ tipo: 'sigue' }));

const VALORES = { A: 3, B: 5, C: 2, D: 7, E: 11 };

/** Fórmulas sin potencias encadenadas, que se escriben igual en FORTRAN y en JavaScript. */
const { formula: formulas } = fc.letrec<{ formula: string; factor: string }>((tie) => ({
  factor: fc.oneof(
    { depthSize: 'small', withCrossShrink: true },
    fc.constantFrom('A', 'B', 'C', 'D', 'E', '4'),
    tie('formula').map((dentro) => `(${dentro})`),
    tie('formula').map((dentro) => `(${dentro})**2`),
    fc.constant('B**C'),
  ),
  formula: fc
    .array(fc.tuple(fc.constantFrom('+', '-', '*', '/'), tie('factor')), { minLength: 1, maxLength: 4 })
    .map((trozos) => trozos.map(([signo, factor], i) => (i === 0 ? factor : ` ${signo} ${factor}`)).join('')),
}));

const enJavaScript = (formula: string): number => {
  const nombres = Object.keys(VALORES);
  // La fórmula sale de `formulas`: solo lleva esos nombres, cifras, signos y paréntesis.
  const cuenta: unknown = Reflect.construct(Function, [...nombres, `return (${formula});`]);
  const resultado: unknown =
    typeof cuenta === 'function' ? Reflect.apply(cuenta, undefined, Object.values(VALORES)) : Number.NaN;
  return typeof resultado === 'number' ? resultado : Number.NaN;
};

test.prop([formulas])(
  'calcular las cantidades da lo que vale la fórmula, antes y después de limpiar',
  (formula) => {
    const trozos = trocear(formula) ?? [];
    expect(esFormula(trozos)).toBe(true);
    const leida = leerEntera(trozos);
    // Sumar 0 quita el signo del cero: −0 y 0 valen lo mismo, y `toEqual` los distingue.
    const valor = enJavaScript(formula) + 0;
    expect(calcular(leida, VALORES) + 0).toEqual(valor);
    expect(calcular(limpiar(leida), VALORES) + 0).toEqual(valor);
  },
);

test.prop([fc.string({ unit: fc.constantFrom('A', 'B', '+', '*', '(', ')', ' ', '?', '-'), maxLength: 60 })])(
  'escriba lo que escriba el lector, la mesa llega al final',
  (formula) => {
    let estado = motor.iniciar({ formula });
    for (let pasos = 0; motor.siguiente(estado) !== null; pasos++) {
      expect(pasos).toBeLessThan(200);
      estado = motor.reducir(estado, { tipo: 'sigue' }).estado;
    }
    expect(estado.fase).toBe('lista');
  },
);
