import { test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { EstadoDeEnteros } from '#dominio/laboratorios/lab01/enteros/estado.ts';
import { ruedaDe } from '#dominio/laboratorios/lab01/enteros/piezas.ts';
import { CON_CALMA, cuentas, historia, PLAZO } from './_pruebas/historia.ts';
import {
  arcoDe,
  byteALaVista,
  columnaHecha,
  coronasDe,
  giroDe,
  huecosHasta,
  puntoEn,
  recorridoDe,
} from './geometria.ts';

/** De vuelta: con 32 y 64 bits, los giros no caben exactos en un `number`. En la rueda más grande no llega a un píxel. */
const CASI_NADA = 1e-6;

describe('la aguja', () => {
  it('en 127 + 1 avanza una marca y ya no se mueve más', () => {
    const recorridos = historia({ a: 127n, b: 1n }).map(({ estado }) => giroDe(estado));
    expect(recorridos).toEqual([127 / 256, ...Array.from({ length: 8 }, () => 0.5)]);
  });

  it('en 255 + 1 da la vuelta y queda en una vuelta justa', () => {
    expect(historia({ a: 255n, b: 1n }).map(({ estado }) => giroDe(estado))[1]).toBe(1);
  });

  it('con IMUL la última copia deshace lo que habían girado las demás', () => {
    const [mul, imul] = (['mul', 'imul'] as const).map((operacion) =>
      historia({ operacion, a: 0xf0n, b: 0xfen }).at(-1),
    );
    expect(mul === undefined ? null : Math.floor(giroDe(mul.estado))).toBe(238);
    expect(imul === undefined ? null : giroDe(imul.estado)).toBe(32 / 256);
  });

  it('de muchas vueltas en un paso solo se siguen dos, y acaba en su sitio', () => {
    const pasos = historia({ operacion: 'mul', a: 0xf0n, b: 0xfen });
    const [antes, ahora] = [pasos.at(-2), pasos.at(-1)];
    if (antes === undefined || ahora === undefined) throw new Error('La cuenta no tiene pasos');
    const { desde, hasta } = recorridoDe(antes.estado, ahora.estado);
    expect(hasta).toBe(giroDe(ahora.estado));
    expect(hasta - desde).toBe(2);
  });

  it('si la cuenta no se hace girando, va por el camino corto', () => {
    const [uno, otro] = [0xf0n, 0x10n].map((a) => historia({ operacion: 'not', a })[0]?.estado);
    if (uno === undefined || otro === undefined) throw new Error('La cuenta no tiene pasos');
    const { desde, hasta } = recorridoDe(uno, otro);
    expect(hasta - desde).toBeCloseTo(32 / 256);
  });

  test.prop([cuentas], CON_CALMA)(
    'acaba siempre en la marca que dice el motor',
    (cambios) => {
      let anterior: EstadoDeEnteros | null = null;
      for (const { estado } of historia(cambios)) {
        const { desde, hasta } = recorridoDe(anterior, estado);
        const { anchura, marca } = ruedaDe(estado);
        const enLaRueda = hasta - Math.floor(hasta);
        expect(Math.abs(enLaRueda - Number(marca) / 2 ** anchura) % 1).toBeLessThan(CASI_NADA);
        expect(Math.abs(hasta - desde)).toBeLessThan(3);
        if (anterior !== null) {
          const salida = desde - giroDe(anterior);
          expect(Math.abs(salida - Math.round(salida))).toBeLessThan(CASI_NADA);
        }
        anterior = estado;
      }
    },
    PLAZO,
  );
});

describe('el arco', () => {
  it('va por donde ha girado la aguja, y si no se ha movido no hay ninguno', () => {
    expect(arcoDe({ desde: 0.25, hasta: 0.25 }, 80)).toBeNull();
    expect(arcoDe({ desde: 0, hasta: 0.25 }, 80)).toBe('M 100 20 A 80 80 0 0 1 180 100');
    expect(arcoDe({ desde: 0, hasta: -0.25 }, 80)).toBe('M 100 20 A 80 80 0 0 0 20 100');
    expect(arcoDe({ desde: 0, hasta: 0.75 }, 80)).toBe('M 100 20 A 80 80 0 1 1 20 100');
  });

  it('de una vuelta para arriba es el círculo entero', () => {
    expect(arcoDe({ desde: 0, hasta: 1.5 }, 80)).toBe('M 100 20 A 80 80 0 0 1 100 180 A 80 80 0 0 1 100 20');
  });
});

describe('las coronas', () => {
  it('con 8 bits llevan número las múltiplos de 32, y cada una se corta en su sitio', () => {
    const { fuera, dentro, corteSinSigno, corteConSigno } = coronasDe(8);
    expect(fuera.map(({ texto }) => texto)).toEqual(['32', '64', '96', '128', '160', '192', '224']);
    expect(dentro.map(({ texto }) => texto)).toEqual(['0', '32', '64', '96', '−96', '−64', '−32']);
    expect(corteSinSigno).toEqual(['255', '0']);
    expect(corteConSigno).toEqual(['127', '−128']);
  });

  it('con más, solo los cuartos', () => {
    const { fuera, dentro, corteSinSigno, corteConSigno } = coronasDe(32);
    expect(fuera.map(({ texto }) => texto)).toEqual(['2³⁰', '2³¹', '3·2³⁰']);
    expect(dentro.map(({ texto }) => texto)).toEqual(['0', '2³⁰', '−2³⁰']);
    expect(corteSinSigno).toEqual(['2³²−1', '0']);
    expect(corteConSigno).toEqual(['2³¹−1', '−2³¹']);
  });

  it('un giro de un cuarto está a la derecha', () => {
    expect(puntoEn(0.25, 50)).toEqual({ x: 150, y: 100 });
    expect(puntoEn(0.5, 50)).toEqual({ x: 100, y: 150 });
  });
});

describe('las columnas', () => {
  it('se sigue la que se acaba de hacer', () => {
    expect(historia({ a: 1n, b: 1n }).map(({ sucesos }) => columnaHecha(sucesos))).toEqual([
      null,
      ...[0, 1, 2, 3, 4, 5, 6, 7],
    ]);
    expect(historia({ operacion: 'div', a: 9n, b: 2n }).map(({ sucesos }) => columnaHecha(sucesos))).toEqual([
      null,
      ...[7, 6, 5, 4, 3, 2, 1, 0],
    ]);
    expect(historia({ operacion: 'not' }).map(({ sucesos }) => columnaHecha(sucesos))).toEqual([null, null]);
  });

  it('al acabar un byte se sigue viendo, y se pasa al siguiente en el paso de después', () => {
    // El primer paso le da la vuelta a B. En el noveno se hace la columna 7, la última del byte 0.
    const vistos = historia({ anchura: 32, operacion: 'cmp', a: 1n, b: 2n }).map(({ estado, sucesos }) =>
      byteALaVista(estado, sucesos),
    );
    expect([9, 10, 17, 18, 25, 26, 33].map((paso) => vistos[paso])).toEqual([0, 1, 1, 2, 2, 3, 3]);
  });

  test.prop([cuentas], CON_CALMA)(
    'el byte que se ve existe, y es el de la columna que se acaba de hacer',
    (cambios) => {
      for (const { estado, sucesos } of historia(cambios)) {
        const byte = byteALaVista(estado, sucesos);
        expect(byte).toBeGreaterThanOrEqual(0);
        expect(byte).toBeLessThan(estado.anchura / 8);
        const hecha = columnaHecha(sucesos);
        if (hecha !== null) expect(byte).toBe(Math.floor(hecha / 8));
      }
    },
    PLAZO,
  );

  it('a la derecha de una columna hay un hueco cada cuatro bits, y uno mayor cada ocho', () => {
    expect([0, 3, 4, 8, 13, 31].map((columna) => huecosHasta(columna))).toEqual([
      { casillas: 0, cuartetos: 0, bytes: 0 },
      { casillas: 3, cuartetos: 0, bytes: 0 },
      { casillas: 4, cuartetos: 1, bytes: 0 },
      { casillas: 8, cuartetos: 1, bytes: 1 },
      { casillas: 13, cuartetos: 2, bytes: 1 },
      { casillas: 31, cuartetos: 4, bytes: 3 },
    ]);
  });
});
