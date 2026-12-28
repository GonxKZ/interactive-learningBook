/** Los hilos, las banderas y los huecos, contra lo que cuentan los recorridos y contra el programa del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-variable-de-flujo-de-datos/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-variable-de-flujo-de-datos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-variable-de-flujo-de-datos/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const programa = readFileSync('ejemplos/logica-flujos-y-actores/variables-que-esperan/variable.py', 'utf8');
const el = (id: string, estado: Estado): Solido => {
  const solido = montaje(estado).solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay «${id}»`);
  return solido;
};
const textos = (estado: Estado): readonly string[] =>
  montaje(estado).solidos.flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));
const pasosDe = (id: string): readonly Estado[] =>
  lamina.recorridos
    .filter((uno) => uno.id === id)
    .flatMap(({ pasos }) =>
      pasos.map((_, i) => {
        const estado = estadoDelPaso(id, i);
        if (estado === undefined) throw new RangeError(`Al paso ${String(i)} de «${id}» le falta su dibujo`);
        return estado;
      }),
    );
const VARIABLES = ['base', 'impuesto', 'total'] as const;
const arriba = (id: string, estado: Estado): boolean => el(`${id}/bandera`, estado).en[1] > 10;
/** El cordel que lleva a la bandera de lo que espera. Suelto está recogido, y no se ve. */
const atado = (hilo: string, estado: Estado): boolean => el(`espera/${hilo}`, estado).luz === 1;
const loQueHay = (id: string, estado: Estado): readonly string[] =>
  (el(`${id}/valor`, estado).impresos ?? []).map(({ texto }) => texto);
const LA_PRIMERA = pasosDe('suma-la-primera');
const LA_ULTIMA = pasosDe('suma-la-ultima');

describe('lo que se lee', () => {
  it('son las órdenes del programa, y el valor es el suyo', () => {
    expect(textos(REPOSO)).toEqual(
      expect.arrayContaining(['base.da(200)', 'b = base.lee()', 'i = impuesto.lee()', 'print(total.lee())']),
    );
    expect(programa).toContain('total.da(base.lee() + impuesto.lee())');
    expect(programa).toContain('impuesto.da(base.lee() * 21 // 100)');
    expect(programa).toContain('base.da(200)');
  });

  it('una variable vacía lo dice, y no enseña un 0 más que cuando se le pone', () => {
    expect(textos(REPOSO).filter((texto) => texto === 'vacío')).toHaveLength(3);
    for (const { id } of lamina.recorridos.filter((uno) => uno.id !== 'con-un-cero'))
      for (const estado of pasosDe(id)) expect(textos(estado)).not.toContain('0');
    expect(pasosDe('con-un-cero').some((estado) => textos(estado).includes('0'))).toBe(true);
  });
});

describe('quien lee antes de tiempo', () => {
  it('se queda atado a la bandera de lo que espera, y se suelta cuando sube', () => {
    const deBase = LA_PRIMERA.map((estado) => arriba('base', estado));
    const sube = deBase.indexOf(true);
    expect(LA_PRIMERA.slice(0, sube).map((estado) => atado('suma', estado))).toEqual(
      LA_PRIMERA.slice(0, sube).map(() => true),
    );
    const enCuanto = LA_PRIMERA[sube];
    expect(enCuanto && atado('suma', enCuanto)).toBe(false);
    // Y detrás vuelve a pararse, ahora por el impuesto.
    const despues = LA_PRIMERA[sube + 1];
    expect(despues && atado('suma', despues)).toBe(true);
  });

  it('si llega cuando ya está todo, no espera nunca', () => {
    expect(LA_ULTIMA.some((estado) => atado('suma', estado))).toBe(false);
  });
});

describe('el valor y la bandera', () => {
  it('primero está el valor y después sube la bandera, que ya no baja', () => {
    for (const recorrido of [LA_PRIMERA, LA_ULTIMA])
      for (const id of VARIABLES) {
        const subidas = recorrido.map((estado) => arriba(id, estado));
        expect(subidas).toEqual([...subidas].sort((a, b) => Number(a) - Number(b)));
        for (const estado of recorrido) if (arriba(id, estado)) expect(loQueHay(id, estado)).toHaveLength(1);
      }
  });

  it('la cuenta es la del programa', () => {
    const base = 200;
    const impuesto = Math.floor((base * 21) / 100);
    const ultimo = LA_PRIMERA.at(-1);
    if (ultimo === undefined) throw new RangeError('Faltan pasos');
    expect(VARIABLES.map((id) => loQueHay(id, ultimo))).toEqual(
      [base, impuesto, base + impuesto].map((valor) => [String(valor)]),
    );
  });

  it('acaba igual llegue la suma la primera o la última', () => {
    const final = (recorrido: readonly Estado[]): readonly Solido[] =>
      montaje(recorrido.at(-1) ?? REPOSO).solidos;
    expect(final(LA_PRIMERA)).toEqual(final(LA_ULTIMA));
  });
});
