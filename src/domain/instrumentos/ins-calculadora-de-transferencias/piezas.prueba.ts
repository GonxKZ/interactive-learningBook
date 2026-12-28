import { describe, expect, it } from 'vitest';
import { iniciar, reducir } from './motor.ts';
import { examinar, invariantes, piezas } from './piezas.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const BASE: Configuracion = {
  total: 3900,
  lote: 1300,
  enlace: { generacion: 4, carriles: 8 },
  arranque: 100,
  calculo: 10,
  solapar: true,
};

const hacer = (
  configuracion: Configuracion,
  ...tipos: readonly ('copiar' | 'calcular' | 'esperar')[]
): Estado =>
  tipos.reduce((estado, tipo) => reducir(estado, { tipo } satisfies Accion).estado, iniciar(configuracion));

const valor = (estado: Estado, id: string): string | undefined => examinar(estado, id)?.valor;

describe('dónde está cada lote', () => {
  it('sale de la memoria, cruza el cable, llena un búfer, se calcula y acaba con los demás', () => {
    const momentos = [
      hacer(BASE),
      hacer(BASE, 'copiar'),
      hacer(BASE, 'copiar', 'esperar'),
      hacer(BASE, 'copiar', 'esperar', 'calcular'),
      hacer(BASE, 'copiar', 'esperar', 'calcular', 'esperar'),
    ];
    expect(
      momentos.map((estado) => examinar(estado, 'lote-1')).map((lote) => [lote?.padre, lote?.valor]),
    ).toEqual([
      ['memoria', 'espera en la memoria'],
      ['cable', 'a punto de salir'],
      ['bufer-1', 'en la tarjeta'],
      ['bufer-1', 'se está calculando'],
      ['acabados', 'hecho'],
    ]);
  });

  it('cada sitio enseña los suyos', () => {
    const estado = hacer(BASE, 'copiar', 'esperar', 'calcular', 'copiar');
    expect(examinar(estado, 'memoria')?.partes).toEqual(['lote-3']);
    expect(examinar(estado, 'cable')?.partes).toEqual(['lote-2']);
    expect(examinar(estado, 'bufer-1')?.partes).toEqual(['lote-1']);
    expect(examinar(estado, 'bufer-2')?.partes).toEqual([]);
    expect(examinar(estado, 'tarjeta')?.partes).toEqual(['calculo', 'bufer-1', 'bufer-2', 'acabados']);
    expect(examinar(hacer(BASE, 'copiar', 'esperar', 'calcular', 'esperar'), 'acabados')?.partes).toEqual([
      'lote-1',
    ]);
  });

  it('si solo se trata de llevar, los lotes se quedan en la tarjeta', () => {
    const estado = hacer({ ...BASE, calculo: null }, 'copiar', 'esperar');
    expect(examinar(estado, 'lote-1')).toMatchObject({ padre: 'tarjeta', valor: 'en la tarjeta' });
    expect(examinar(estado, 'tarjeta')).toMatchObject({
      partes: ['lote-1'],
      valor: '1 de 3 lotes recibidos',
    });
    for (const id of ['calculo', 'bufer-1', 'acabados']) expect(examinar(estado, id)).toBeNull();
  });

  it('con todo en un lote, la tarjeta lo cuenta en singular', () => {
    const { total } = BASE;
    expect(valor(hacer({ ...BASE, calculo: null, lote: total }), 'tarjeta')).toBe('0 de 1 lote recibido');
    expect(valor(hacer({ ...BASE, lote: total }), 'tarjeta')).toBe('0 de 1 lote calculado');
  });
});

describe('lo que dice cada pieza', () => {
  it('la memoria cuenta los que faltan por salir', () => {
    expect(valor(hacer(BASE), 'memoria')).toBe('3 lotes por mandar');
    expect(valor(hacer(BASE, 'copiar', 'esperar', 'copiar'), 'memoria')).toBe('1 lote por mandar');
    expect(valor(hacer({ ...BASE, lote: 3900 }, 'copiar'), 'memoria')).toBe('todo mandado');
  });

  const cifras = (estado: Estado, id: string): readonly (readonly [string, string])[] =>
    (examinar(estado, id)?.cifras ?? []).map(({ nombre, valor: cuanto }) => [nombre, cuanto] as const);

  it('el cable dice lo que da y en qué se le va el tiempo', () => {
    expect(cifras(hacer(BASE), 'cable')).toEqual([['Lo que da en cada sentido', '15,75 GB/s']]);
    // De los 313 ns, 100 en preparar el envío, 83 en llevarlo y los demás parado.
    expect(cifras(hacer(BASE, 'copiar', 'esperar', 'calcular', 'esperar'), 'cable')).toEqual([
      ['Lo que da en cada sentido', '15,75 GB/s'],
      ['Tiempo llevando datos', '27 %'],
      ['Tiempo poniendo envíos en marcha', '32 %'],
    ]);
  });

  it('con el arranque largo, el cable no presume de llevar datos', () => {
    const largo = { ...BASE, arranque: 5000, calculo: null };
    expect(cifras(hacer(largo, 'copiar', 'esperar'), 'cable').slice(1)).toEqual([
      ['Tiempo llevando datos', '2 %'],
      ['Tiempo poniendo envíos en marcha', '98 %'],
    ]);
  });

  it('el cable cuenta también lo que lleva hecho del envío que está a medias', () => {
    const estado = hacer(BASE, 'copiar', 'esperar', 'calcular', 'copiar', 'esperar');
    // En 313 ns, el primero entero (100 y 83), y del segundo, 100 y 30.
    expect(cifras(estado, 'cable').slice(1)).toEqual([
      ['Tiempo llevando datos', '36 %'],
      ['Tiempo poniendo envíos en marcha', '64 %'],
    ]);
    expect(cifras(estado, 'calculo')).toEqual([
      ['Lo que calcula', '10 GB/s'],
      ['Tiempo que ha estado trabajando', '42 %'],
    ]);
  });

  it('un envío se prepara y luego viaja, y el lote lo dice también', () => {
    expect(valor(hacer(BASE), 'cable')).toBe('parado');
    expect(valor(hacer(BASE, 'copiar'), 'cable')).toBe('se prepara el lote 1');
    const viajando = hacer(BASE, 'copiar', 'esperar', 'calcular', 'copiar', 'esperar');
    expect(valor(viajando, 'cable')).toBe('lleva el lote 2');
    expect(valor(viajando, 'lote-2')).toBe('en camino');
    expect(valor(hacer({ ...BASE, arranque: 0 }, 'copiar'), 'cable')).toBe('lleva el lote 1');
  });

  it('el cable parado dice a quién espera, si espera a alguien', () => {
    const porTurnos = { ...BASE, solapar: false };
    expect(examinar(hacer(porTurnos, 'copiar', 'esperar', 'calcular'), 'cable')?.relaciones).toMatchObject([
      { tipo: 'alimenta', hacia: 'tarjeta' },
      { tipo: 'espera', hacia: 'calculo' },
    ]);
    expect(examinar(hacer(BASE, 'copiar', 'esperar', 'calcular'), 'cable')?.relaciones).toMatchObject([
      { tipo: 'alimenta', hacia: 'tarjeta' },
    ]);
  });

  it('el cálculo dice con qué lote está y de qué búfer lee', () => {
    const estado = hacer(BASE, 'copiar', 'esperar', 'calcular');
    expect(examinar(estado, 'calculo')).toMatchObject({
      padre: 'tarjeta',
      valor: 'con el lote 1',
      relaciones: [{ tipo: 'necesita', hacia: 'bufer-1' }],
    });
    expect(examinar(hacer(BASE), 'calculo')).toMatchObject({ valor: 'parado', relaciones: [] });
  });

  it('un búfer está libre, llenándose u ocupado', () => {
    const estado = hacer(BASE, 'copiar', 'esperar', 'copiar');
    expect(valor(estado, 'bufer-1')).toBe('guarda el lote 1');
    expect(valor(estado, 'bufer-2')).toBe('se llena con el lote 2');
    expect(valor(hacer(BASE), 'bufer-2')).toBe('libre');
    expect(examinar(estado, 'bufer-3')).toBeNull();
    expect(examinar(hacer({ ...BASE, solapar: false }), 'bufer-2')).toBeNull();
    expect(examinar(hacer({ ...BASE, solapar: false }), 'bufer-1')?.nombre).toBe('Búfer');
  });

  it('la tarjeta cuenta los lotes con los que ha acabado', () => {
    expect(valor(hacer(BASE, 'copiar', 'esperar', 'calcular', 'esperar'), 'tarjeta')).toBe(
      '1 de 3 lotes calculados',
    );
  });

  it('no hay más piezas que las que hay', () => {
    const estado = hacer(BASE);
    expect(piezas(estado)).toEqual(['memoria', 'cable', 'tarjeta']);
    for (const id of ['lote-0', 'lote-4', 'lote-', 'lote-01', 'bufer-0', 'nada']) {
      expect(examinar(estado, id)).toBeNull();
    }
  });
});

describe('los invariantes', () => {
  const rotos = (estado: Estado, cambio: Partial<Estado>): readonly string[] => {
    const roto = { ...estado, ...cambio };
    return invariantes
      .filter(({ seCumple, exigible }) => (exigible?.(roto) ?? true) && !seCumple(roto))
      .map(({ nombre }) => nombre);
  };
  const enMarcha = hacer(BASE, 'copiar', 'esperar', 'copiar', 'calcular');

  it('se cumplen con todo en marcha', () => {
    expect(rotos(enMarcha, {})).toEqual([]);
  });

  it('notan un cálculo con un lote que no ha llegado', () => {
    expect(rotos(enMarcha, { calculando: { lote: 2, empezo: 0, acaba: 999 } })).toEqual([
      'solo se calcula con lo que ha llegado',
    ]);
  });

  it('notan un lote sin búfer', () => {
    expect(
      rotos(enMarcha, { copiados: 2, copiando: { lote: 3, empezo: 0, viaja: 100, acaba: 999 } }),
    ).toEqual(['cada lote que está en la tarjeta tiene su búfer']);
  });

  it('notan algo que debería haber acabado', () => {
    expect(rotos(enMarcha, { momento: 366 })).toEqual(['nada sigue en marcha después de acabar']);
  });

  it('notan que el cable y la tarjeta trabajan a la vez cuando iban por turnos', () => {
    const porTurnos = hacer({ ...BASE, solapar: false }, 'copiar', 'esperar', 'calcular');
    const aLaVez = { copiando: { lote: 2, empezo: 183, viaja: 283, acaba: 366 } };
    expect(rotos(porTurnos, aLaVez)).toContain('por turnos, el cable y la tarjeta no trabajan a la vez');
    const exigible = invariantes.at(-1)?.exigible;
    expect(exigible?.(enMarcha)).toBe(false);
    expect(exigible?.(hacer({ ...BASE, lote: 3900 }))).toBe(true);
    expect(exigible?.(hacer({ ...BASE, calculo: null }))).toBe(true);
    expect(exigible?.(hacer({ ...BASE, solapar: false }))).toBe(true);
  });
});
