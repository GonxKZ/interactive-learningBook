import { describe, expect, it } from 'vitest';
import { CANDIDATAS, calcular, enL, escribir } from './expresion.ts';
import { CUADRADO_MAS_X, PRODUCTO, mesaDeSintesis } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const hastaElFinal = (desde: Estado) => {
  let estado = desde;
  let pasos = 0;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
    pasos += 1;
  }
  return { estado, pasos };
};
const buscar = (cambios: Partial<Configuracion>): Estado =>
  hastaElFinal(
    motor.iniciar({ objetivo: CUADRADO_MAS_X, ejemplos: [0, 1], aprende: false, lote: 200, ...cambios }),
  ).estado;
const sale = ({ encontrada }: Estado): string | null => (encontrada === null ? null : escribir(encontrada));

describe('las expresiones', () => {
  it('van de la más corta a la más larga', () => {
    expect(CANDIDATAS.slice(0, 7).map(escribir)).toEqual(['x', '1', '2', 'x + x', 'x - x', 'x * x', 'x + 1']);
    const hojas = CANDIDATAS.map((una) => escribir(una).match(/x|1|2/gu)?.length ?? 0);
    expect(hojas.every((cuantas, lugar) => cuantas >= (hojas[lugar - 1] ?? 0))).toBe(true);
  });

  it('se escriben con los paréntesis que hacen falta, y L da lo mismo que la cuenta', () => {
    expect(escribir(PRODUCTO)).toBe('(x + 1) * (x + 2)');
    for (let lugar = 0; lugar < CANDIDATAS.length; lugar += 97) {
      const una = CANDIDATAS[lugar];
      if (una === undefined) continue;
      for (const x of [-7, 0, 3]) expect(enL(escribir(una), x)).toBe(String(calcular(una, x)));
    }
  });
});

describe('buscar', () => {
  it('con dos ejemplos se conforma con otra más corta', () => {
    const estado = buscar({});
    expect(sale(estado)).toBe('x + x');
    expect(estado.revision).toEqual({ coinciden: 2, distinto: -1 });
  });

  it('con el 1 y el 2 da con la buena', () => {
    const estado = buscar({ ejemplos: [1, 2] });
    expect(sale(estado)).toBe('x + x * x');
    expect(estado.revision?.distinto).toBeNull();
  });

  it('si se le enseña dónde falla, acaba acertando con tres ejemplos', () => {
    const estado = buscar({ objetivo: PRODUCTO, ejemplos: [0], aprende: true });
    expect(sale(estado)).toBe('(x + 1) * (x + 2)');
    expect(estado.ejemplos).toHaveLength(3);
  });

  it('se rinde si no hay ninguna tan corta', () => {
    const cubo = { operador: '*', izquierda: PRODUCTO, derecha: PRODUCTO } as const;
    const estado = buscar({ objetivo: cubo, ejemplos: [0, 1, 2, 3], lote: 5000 });
    expect([sale(estado), estado.probadas]).toEqual([null, CANDIDATAS.length]);
  });

  it('todas las escenas acaban antes de su horizonte', () => {
    for (const { configuracion, comparar, horizonte } of mesaDeSintesis.escenarios)
      for (const una of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])])
        expect(hastaElFinal(motor.iniciar(una)).pasos).toBeLessThanOrEqual(horizonte);
  });
});

describe('añadir un ejemplo', () => {
  it('tira la que había si no lo acierta, y sigue desde donde estaba', () => {
    const { estado, sucesos } = motor.reducir(buscar({}), { tipo: 'ejemplo', x: 3 });
    expect(sucesos[0]).toMatchObject({ tipo: 'ejemplo-nuevo', sale: 12, tira: 'x + x' });
    expect([estado.encontrada, estado.probadas, estado.acabado]).toEqual([null, 4, false]);
    expect(sale(hastaElFinal(estado).estado)).toBe('x + x * x');
  });

  it('deja la que había si también lo acierta', () => {
    const antes = buscar({ ejemplos: [1, 2] });
    const { estado } = motor.reducir(antes, { tipo: 'ejemplo', x: 9 });
    expect([sale(estado), estado.acabado, estado.ejemplos.length]).toEqual(['x + x * x', true, 3]);
  });

  it('no admite uno repetido, ni con decimales, ni demasiado grande', () => {
    const antes = buscar({});
    for (const x of [1, 2.5, 1001, Number.NaN])
      expect(motor.reducir(antes, { tipo: 'ejemplo', x }).estado).toBe(antes);
  });
});

describe('quitar un ejemplo', () => {
  it('vuelve a empezar, porque ahora puede valer una que se había descartado', () => {
    const { estado, sucesos } = motor.reducir(buscar({ ejemplos: [1, 2] }), { tipo: 'quita', x: 2 });
    expect(sucesos[0]).toMatchObject({ tipo: 'ejemplo-menos', x: 2 });
    expect([estado.probadas, estado.encontrada, estado.acabado]).toEqual([0, null, false]);
    expect(sale(hastaElFinal(estado).estado)).toBe('2');
  });

  it('no deja sin ninguno, ni quita uno que no está', () => {
    const antes = buscar({ ejemplos: [2] });
    expect(motor.reducir(antes, { tipo: 'quita', x: 2 })).toMatchObject({
      estado: antes,
      sucesos: [{ tipo: 'no-sirve', motivo: 'es-el-unico' }],
    });
    expect(motor.reducir(antes, { tipo: 'quita', x: 5 }).sucesos[0]).toMatchObject({ motivo: 'no-esta' });
  });
});
