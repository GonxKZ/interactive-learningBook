/** Las canicas, la barrera y el hueco, contra lo que cuenta el recorrido y contra el programa del capítulo. */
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
const hondo = (id: string, estado: Estado): number => el(id, estado).en[2];
const PASOS = lamina.recorridos.flatMap(({ id, pasos }) => pasos.map((_, i) => estadoDelPaso(id, i)));
const [NACE, ESPERA, DA, AVISA, TARDIO] = PASOS;
if (!NACE || !ESPERA || !DA || !AVISA || !TARDIO) throw new RangeError('Faltan pasos');
const levantada = (estado: Estado): boolean => Math.abs(el('barrera/antes', estado).giro?.[2] ?? 0) > 30;
const valores = (estado: Estado): number => textos(estado).filter((texto) => texto === '200').length;

describe('lo que se lee', () => {
  it('son los nombres del programa, y el valor es el suyo', () => {
    expect(textos(REPOSO)).toEqual(expect.arrayContaining(['suma', 'impuesto', 'da(200)', 'lee()', 'base']));
    expect(programa).toContain('"suma": lambda: total.da(base.lee()');
    expect(programa).toContain('"impuesto": lambda: impuesto.da(base.lee()');
    expect(programa).toContain('base.da(200)');
  });

  it('un hueco vacío no lleva un 0 en ningún momento', () => {
    for (const estado of [REPOSO, ...PASOS]) expect(textos(estado)).not.toContain('0');
  });
});

describe('quien llega antes', () => {
  it('se para delante de la barrera, y sigue en cuanto se levanta', () => {
    const barrera = hondo('barrera/antes', ESPERA);
    expect(hondo('canica/antes', NACE)).toBeLessThan(hondo('canica/antes', ESPERA));
    expect(hondo('canica/antes', ESPERA)).toBeLessThan(barrera);
    expect(barrera - hondo('canica/antes', ESPERA)).toBeLessThan(2);
    expect(hondo('canica/antes', DA)).toBe(hondo('canica/antes', ESPERA));
    expect(hondo('canica/antes', AVISA)).toBeGreaterThan(barrera + 2);
  });

  it('en el papel está esperando, con el hueco vacío', () => {
    expect(hondo('canica/antes', REPOSO)).toBe(hondo('canica/antes', ESPERA));
    expect(levantada(REPOSO)).toBe(false);
    expect(el('valor', REPOSO).en[2]).toBeLessThan(hondo('vaso', REPOSO) - 2);
  });
});

describe('el valor y el aviso', () => {
  it('primero cae el 200 y después se levanta la barrera, que ya no baja', () => {
    expect(PASOS.map(levantada)).toEqual([false, false, false, true, true]);
    expect(Math.abs(hondo('valor', DA) - hondo('vaso', DA))).toBeLessThan(1.5);
    expect(hondo('valor', ESPERA)).toBeLessThan(hondo('vaso', ESPERA) - 2);
  });

  it('cada lector se lleva el mismo, y el del hueco sigue ahí', () => {
    expect(PASOS.map(valores)).toEqual([1, 1, 1, 2, 3]);
    expect(hondo('valor', TARDIO)).toBe(hondo('valor', DA));
  });
});

it('quien llega después pasa de largo', () => {
  expect(hondo('canica/despues', AVISA)).toBe(hondo('canica/despues', NACE));
  expect(hondo('canica/despues', TARDIO)).toBe(hondo('canica/antes', TARDIO));
});
