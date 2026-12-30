import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { mesaDeLaPereza } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function relato(configuracion: Configuracion): {
  readonly textos: readonly string[];
  readonly estados: readonly Estado[];
} {
  const estados = [motor.iniciar(configuracion)];
  const textos: string[] = [];
  for (;;) {
    const ahora = estados.at(-1);
    const accion = ahora === undefined ? null : motor.siguiente(ahora);
    if (ahora === undefined || accion === null || textos.length > 200) return { textos, estados };
    const { estado, sucesos } = motor.reducir(ahora, accion);
    estados.push(estado);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
}
const deUna = (programa: string): Configuracion => ({ programa, papel: 'una', rival: 'valor' });
const deOtra = (programa: string, rival: Configuracion['rival'] = 'valor'): Configuracion => ({
  programa,
  papel: 'otra',
  rival,
});
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = motor.examinar(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}

const PROGRAMA = 'doble(x) = x + x\nprimero(x, y) = x\ndoble(primero(3 * 4, 5 * 6))';

describe('cada paso se cuenta', () => {
  it('por necesidad', () => {
    expect(relato(deUna(PROGRAMA)).textos).toEqual([
      'Llama a `doble`. La caja `x₁` se crea con la cuenta sin hacer.',
      'Hace falta `x₁`. Llama a `primero`. La caja `x₂` se crea con la cuenta sin hacer. `y` no la usa nadie, así que su caja se tira.',
      'Hace falta `x₂`. Calcula `3 * 4` y da 12, que se guarda en `x₂` y en `x₁`.',
      'Calcula `12 + 12` y da 24. Es el resultado.',
    ]);
  });

  it('por valor', () => {
    expect(relato(deOtra(PROGRAMA)).textos).toEqual([
      'Calcula `3 * 4` y da 12, porque hay que tenerlo antes de llamar a `primero`.',
      'Calcula `5 * 6` y da 30, porque hay que tenerlo antes de llamar a `primero`.',
      'Llama a `primero`. La caja `x₁` se crea con su valor. `y` no la usa nadie, así que su caja se tira.',
      'Llama a `doble`. La caja `x₂` se crea con su valor.',
      'Calcula `12 + 12` y da 24. Es el resultado.',
    ]);
  });

  it('por nombre', () => {
    expect(relato(deOtra('doble(x) = x + x\ndoble(3 * 4)', 'nombre')).textos).toEqual([
      'Llama a `doble`. La caja `x₁` se crea con la cuenta sin hacer.',
      'Hace falta `x₁`. Calcula `3 * 4` y da 12, que no se guarda.',
      'Hace falta `x₁`. Calcula `3 * 4` y da 12, que no se guarda.',
      'Calcula `12 + 12` y da 24. Es el resultado.',
    ]);
  });

  it('con una elección y una caja que se comparte', () => {
    const programa = 'f(n) = si n == 0 entonces 7 si no g(n)\ng(m) = m + 1\nf(2)';
    expect(relato(deUna(programa)).textos).toEqual([
      'Llama a `f`. La caja `n₁` se crea con su valor.',
      'Calcula `2 == 0` y da no, así que sigue por el `si no`.',
      'Llama a `g` con una caja que ya existía.',
      'Calcula `2 + 1` y da 3. Es el resultado.',
    ]);
  });

  it('con varias cajas de una vez', () => {
    const [primera, segunda] = relato(
      deUna('f(x, y, i) = g(x + 1, y, 3)\ng(a, b, c) = 1\nf(1, 2, 3 * 4)'),
    ).textos;
    expect(primera).toBe(
      'Llama a `f`. Las cajas `x₁` e `y₁` se crean con su valor. `i` no la usa nadie, así que su caja se tira.',
    );
    expect(segunda).toBe(
      'Llama a `g`. `a`, `b` y `c` no las usa nadie, así que sus cajas se tiran. El resultado es 1.',
    );
  });

  it('cuando falla', () => {
    const { textos } = relato(deOtra('primero(x, y) = x\nprimero(2, 1 / 0)'));
    expect(textos.at(-1)).toBe('Se para con un error: división por cero.');
  });

  it('y cuando ya ha acabado', () => {
    const final = relato(deUna('1 + 1')).estados.at(-1) ?? motor.iniciar(deUna('1'));
    const [suceso] = motor.reducir(final, { tipo: 'seguir' }).sucesos;
    expect(suceso === undefined ? null : motor.narrar(suceso).texto).toBe(
      'Ya está hecho. Cambia el programa para repetir.',
    );
  });
});

describe('las piezas', () => {
  it('una caja enseña su cuenta con las cajas de las que depende', () => {
    const cuenta = 'cuenta(n, a) = si n == 0 entonces a si no cuenta(n - 1, a + 1)\ncuenta(3, 0)';
    const { estados } = relato(deUna(cuenta));
    const conDos = estados.find(({ cajas }) => cajas.some(({ nombre, vez }) => nombre === 'a' && vez === 3));
    if (conDos === undefined) throw new Error('No llega a la tercera');
    const tercera = conDos.cajas.find(({ nombre, vez }) => nombre === 'a' && vez === 3);
    const segunda = conDos.cajas.find(({ nombre, vez }) => nombre === 'a' && vez === 2);
    const suya = pieza(conDos, `caja-${tercera?.id ?? 0}`);
    expect([suya.nombre, suya.valor]).toEqual(['La caja `a₃`', '`a₂ + 1`, sin hacer']);
    expect(suya.relaciones).toMatchObject([{ tipo: 'necesita', hacia: `caja-${segunda?.id ?? 0}` }]);
  });

  it('el montón dice cuántas hay y cuántas ha llegado a haber', () => {
    const final = relato(deUna(PROGRAMA)).estados.at(-1) ?? motor.iniciar(deUna(PROGRAMA));
    expect(pieza(final, 'cajas').valor).toBe('ninguna, y ha llegado a haber 2');
    expect(pieza(final, 'operaciones').valor).toBe('2');
    expect(pieza(final, 'cuenta').valor).toBe('24');
  });

  it('la cuenta se enseña con lo que falta por hacer', () => {
    const [inicio, llamada, , calculada] = relato(deUna(PROGRAMA)).estados;
    if (inicio === undefined || llamada === undefined || calculada === undefined) throw new Error('Son más');
    expect(pieza(inicio, 'cuenta').valor).toBe('`doble(primero(3 * 4, 5 * 6))`');
    expect(pieza(llamada, 'cuenta').valor).toBe('`x₁ + x₁`');
    expect(pieza(calculada, 'cuenta').valor).toBe('`12 + x₁`');
  });
});

describe('el ejercicio «La pereza que sale cara»', () => {
  const maximos = (programa: string): readonly number[] =>
    [deUna(programa), deOtra(programa)].map((una) => relato(una).estados.at(-1)?.maximo ?? 0);

  it('un acumulador llega a tener cinco veces más cajas que por valor, y forzándolo baja', () => {
    const [perezosa = 0, estricta = 0] = maximos(
      'cuenta(n, a) = si n == 0 entonces a si no cuenta(n - 1, a + 1)\ncuenta(7, 0)',
    );
    expect(perezosa).toBeGreaterThanOrEqual(5 * estricta);
    const [forzada = 0] = maximos(
      'cuenta(n, a) = si n == 0 entonces a si no cuenta(n - 1, !(a + 1))\ncuenta(7, 0)',
    );
    expect(forzada).toBeLessThan(5 * estricta);
  });
});

describe('las escenas', () => {
  it.each(mesaDeLaPereza.escenarios.map((escena) => [escena.id, escena] as const))(
    '%s acaba dentro de su horizonte, de las dos maneras',
    (_, { configuracion, horizonte, comparar }) => {
      for (const una of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])])
        expect(relato(una).textos.length).toBeLessThanOrEqual(horizonte);
    },
  );
});
