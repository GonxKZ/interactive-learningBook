import { describe, expect, it } from 'vitest';
import { mesaDeLosMensajes } from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/motor.ts';
import { ALTO, busquedasDe, CARRETERA, trazoDe } from './recorrido.ts';

const escena = (id: string): Configuracion => {
  const suya = mesaDeLosMensajes.escenarios.find((una) => una.id === id);
  if (suya === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return suya.configuracion;
};
const seguir = (configuracion: Configuracion, pasos: number): Estado =>
  Array.from({ length: pasos }).reduce<Estado>(
    (estado) => motor.reducir(estado, { tipo: 'sigue' }).estado,
    motor.iniciar(configuracion),
  );

const RECIBO = escena('el-recibo-de-un-camion');

describe('las búsquedas de una historia', () => {
  it('antes de empezar hay una, y todavía no ha mirado en ningún sitio', () => {
    expect(busquedasDe(motor.iniciar(RECIBO))).toEqual([
      { mensaje: 'recibo', entra: 'fuera', miradas: [], va: 'camion', encontrado: false, da: null },
    ]);
  });

  it('con `self` la segunda empieza otra vez en la clase del objeto', () => {
    const [primera, segunda, ...demas] = busquedasDe(seguir(RECIBO, 3));
    expect(primera).toEqual({
      mensaje: 'recibo',
      entra: 'fuera',
      miradas: ['camion', 'vehiculo'],
      va: null,
      encontrado: true,
      da: null,
    });
    expect(segunda).toEqual({
      mensaje: 'tarifa',
      entra: 'self',
      miradas: [],
      va: 'camion',
      encontrado: false,
      da: null,
    });
    expect(demas).toEqual([]);
  });

  it('cada una se queda con lo que ha contestado, y la de fuera es la última en saberlo', () => {
    const deTarifa = escena('self-y-super');
    const da = (pasos: number) => busquedasDe(seguir(deTarifa, pasos)).map((una) => una.da);
    expect(da(4)).toEqual([null, 9]);
    expect(da(5)).toEqual([12, 9]);
    expect(busquedasDe(seguir(deTarifa, 5)).map(({ entra }) => entra)).toEqual(['fuera', 'super']);
  });

  it('si nadie lo entiende, no contesta ninguna', () => {
    const [una, ...demas] = busquedasDe(seguir(escena('nadie-lo-entiende'), 3));
    expect(demas).toEqual([]);
    expect(una).toMatchObject({ miradas: ['camion', 'vehiculo', 'object'], va: null, encontrado: false });
    expect(una?.da).toBeNull();
  });

  it('nunca hay más de seis, aunque el método se llame a sí mismo', () => {
    const conSelf = { ...escena('self-y-super'), pide: 'self' } as const;
    const todas = busquedasDe(seguir(conSelf, 20));
    expect(todas).toHaveLength(6);
    expect(todas.every(({ miradas, da }) => miradas.length === 1 && da === null)).toBe(true);
  });
});

describe('por dónde va la raya', () => {
  const trazos = (configuracion: Configuracion, pasos: number) =>
    busquedasDe(seguir(configuracion, pasos)).map((una, cual, todas) => trazoDe(una, cual, todas[cual - 1]));
  const alturas = (puntos: readonly (readonly [number, number])[] | undefined) =>
    (puntos ?? []).map(([, y]) => y);

  it('la primera sale de la carretera y sube', () => {
    const [primera] = trazos(RECIBO, 2);
    expect(primera?.[0]).toEqual([0, CARRETERA]);
    expect(alturas(primera).at(-1)).toBeLessThan(ALTO / 2);
  });

  it('con `self` baja hasta el objeto, y con `super`, no', () => {
    const [, conSelf] = trazos(RECIBO, 3);
    expect(Math.max(...alturas(conSelf))).toBe(CARRETERA);
    const [antes, conSuper] = trazos(escena('self-y-super'), 2);
    expect(Math.max(...alturas(conSuper))).toBe(alturas(antes).at(-1));
    expect(Math.min(...alturas(conSuper))).toBeLessThan(alturas(antes).at(-1) ?? 0);
  });

  it('ninguna se sale de su dibujo ni pisa a otra', () => {
    const conSelf = { ...escena('self-y-super'), pide: 'self' } as const;
    trazos(conSelf, 20).forEach((puntos, cual) => {
      for (const [x, y] of puntos) {
        expect(x).toBeGreaterThanOrEqual(cual === 0 ? 0 : cual - 0.5);
        expect(x).toBeLessThanOrEqual(cual + 0.5);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(ALTO);
      }
    });
  });
});
