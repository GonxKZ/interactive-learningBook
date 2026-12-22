import { describe, expect, it } from 'vitest';
import { DDR3, iniciar, reducir, siguiente } from './motor.ts';
import { examinar, invariantes, piezas } from './piezas.ts';
import type { Configuracion, Estado } from './tipos.ts';

const BASE: Configuracion = {
  tiempos: DDR3,
  cola: [7, 12],
  bufer: 'uno-por-banco',
  refresco: null,
  golpeo: null,
};

function alCabo(configuracion: Configuracion, pasos: number): Estado {
  let estado = iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = siguiente(estado);
    if (accion !== null) estado = reducir(estado, accion).estado;
  }
  return estado;
}

const valor = (estado: Estado, id: string): string | undefined => examinar(estado, id)?.valor;

describe('las piezas del banco', () => {
  it('el búfer dice qué fila tiene, y la fila, que está abierta', () => {
    const cerrado = alCabo(BASE, 0);
    expect(valor(cerrado, 'bufer')).toBe('vacío');
    expect(valor(cerrado, 'fila-7')).toBe('cerrada');
    const abierto = alCabo(BASE, 1);
    expect(valor(abierto, 'bufer')).toBe('fila 7');
    expect(valor(abierto, 'fila-7')).toBe('abierta');
    expect(examinar(abierto, 'fila-7')?.relaciones).toMatchObject([{ tipo: 'copia', hacia: 'bufer' }]);
  });

  it('una petición atendida deja la cola y pasa a manos del procesador', () => {
    const antes = alCabo(BASE, 1);
    expect(examinar(antes, 'peticion-1')).toMatchObject({
      padre: 'controlador',
      valor: 'la están atendiendo',
    });
    expect(examinar(antes, 'peticion-2')).toMatchObject({ padre: 'controlador', valor: 'espera' });
    const despues = alCabo(BASE, 2);
    expect(examinar(despues, 'peticion-1')).toMatchObject({ padre: 'procesador', valor: '30 ns' });
    expect(examinar(despues, 'controlador')?.partes).toEqual(['peticion-2']);
    expect(examinar(despues, 'procesador')?.partes).toEqual(['peticion-1']);
  });

  it('una petición atendida dice aparte lo que esperó', () => {
    const golpeo = { filas: [100, 300], tanda: 10_000, repasos: 1 } as const;
    const estado = alCabo({ ...BASE, cola: [99], golpeo }, 40);
    expect(examinar(estado, 'peticion-1')).toMatchObject({
      valor: '30 ns',
      cifras: [{ nombre: 'Lo que esperó a que le tocara', valor: '14 ms' }],
    });
    expect(examinar(alCabo(BASE, 2), 'peticion-1')?.cifras).toEqual([]);
  });

  it('recién llegada a un banco parado, espera, y nadie la está atendiendo', () => {
    const cerrado = reducir(alCabo(BASE, 9), { tipo: 'cerrar', fila: 12 }).estado;
    const parado = reducir(cerrado, { tipo: 'pedir', fila: 3 }).estado;
    expect(valor(parado, 'peticion-3')).toBe('espera');
  });

  it('con un búfer por subarray, cada uno se examina por separado', () => {
    const estado = alCabo({ ...BASE, cola: [100, 700], bufer: 'uno-por-subarray' }, 4);
    expect(valor(estado, 'bufer-0')).toBe('fila 100');
    expect(valor(estado, 'bufer-1')).toBe('fila 700');
    expect(examinar(estado, 'bufer')).toBeNull();
  });

  it('las filas de al lado solo aparecen cuando alguien golpea, y cuentan los golpes', () => {
    expect(examinar(alCabo(BASE, 1), 'fila-8')).toBeNull();
    const golpeo = { filas: [100, 300], tanda: 10_000, repasos: 1 } as const;
    const estado = alCabo({ ...BASE, cola: [], golpeo }, 1);
    expect(valor(estado, 'fila-101')).toBe('10\u202f000 golpes');
    expect(valor(alCabo({ ...BASE, cola: [], golpeo }, 14), 'fila-101')).toBe('ha perdido bits');
    expect(examinar(estado, 'fila-100')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'fila-99',
      'fila-101',
    ]);
  });

  it('un solo golpe se cuenta en singular', () => {
    const golpeo = { filas: [100, 300], tanda: 10_000, repasos: 1 } as const;
    const abierta = reducir(iniciar({ ...BASE, golpeo }), { tipo: 'abrir', fila: 20 }).estado;
    expect(valor(abierta, 'fila-21')).toBe('1 golpe');
  });

  it('no hay más piezas que las que hay', () => {
    const estado = alCabo(BASE, 0);
    for (const id of ['fila-9999', 'fila-', 'peticion-3', 'peticion-0', 'bufer-0', 'nada']) {
      expect(examinar(estado, id)).toBeNull();
    }
    expect(piezas(estado)).toEqual(['controlador', 'banco', 'procesador']);
  });
});

describe('los invariantes', () => {
  const roto = (cambio: Partial<Estado>): readonly string[] => {
    const estado = { ...alCabo(BASE, 2), ...cambio };
    return invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
  };

  it('se cumplen en un banco que funciona', () => {
    expect(roto({})).toEqual([]);
  });

  it('notan dos filas en el mismo búfer', () => {
    const abiertas = [
      { fila: 7, desde: 0 },
      { fila: 12, desde: 0 },
    ];
    expect(roto({ abiertas })).toEqual(['en cada búfer hay una fila como mucho']);
  });

  it('notan una fila cerrada antes de tiempo', () => {
    expect(roto({ ultimoCierre: 34 })).toEqual([
      'ninguna fila se cierra antes de que sus celdas se hayan rellenado',
    ]);
    expect(roto({ ultimoCierre: 35 })).toEqual([]);
  });

  it('notan una petición perdida', () => {
    expect(roto({ pendientes: [] })).toEqual([
      'cada petición está en la cola o se ha atendido, una sola vez',
    ]);
  });

  it('notan una fila estropeada, y no lo exigen si en un plazo caben golpes de sobra', () => {
    expect(roto({ estropeadas: [3] })).toEqual(['nadie cambia un bit que no ha escrito']);
    const protege = invariantes.find(({ exigible }) => exigible !== undefined)?.exigible;
    const golpeo = { filas: [100, 300], tanda: 10_000, repasos: 1 } as const;
    const con = (cada: number): Estado => iniciar({ ...BASE, golpeo, refresco: { cada, dura: 1_310_720 } });
    expect(protege?.(con(64_000_000))).toBe(false);
    expect(protege?.(con(8_200_000))).toBe(true);
    expect(protege?.(iniciar(BASE))).toBe(true);
    expect(protege?.(iniciar({ ...BASE, golpeo }))).toBe(false);
    // Entre la 100 y la 102, la 101 recibe el doble: 140 000 golpes en 7 ms.
    const pegadas = { ...golpeo, filas: [100, 102] } as const;
    const refresco = { cada: 8_200_000, dura: 1_310_720 };
    expect(protege?.(iniciar({ ...BASE, golpeo: pegadas, refresco }))).toBe(false);
  });
});
