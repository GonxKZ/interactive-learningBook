import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { caminoDe, compilada, LINEA, lineasDeTodos, mideTramo, saltosDe, seDa } from './funcion.ts';
import { GRABADO } from './grabado.ts';
import { claveDe, CORRIENTE, VECES } from './perfil.ts';
import type { Pedido, Perfil } from './perfil.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/lo-que-hace-el-compilador/disposicion/resultados.json', 'utf8')));

/** Cuatro renglones por perfil: su nombre, los trozos, los saltos y las cuentas de los ocho pedidos. */
const renglones = (pasos[0]?.salida ?? '').split('\n').map((renglon) => renglon.trim());
const grabados = Array.from({ length: Math.floor(renglones.length / 4) }, (_, cual) => {
  const [nombre = '', trozos = '', saltos = '', cuentas = ''] = renglones.slice(4 * cual, 4 * cual + 4);
  return { clave: nombre === 'sin perfil' ? 'sin' : nombre.replaceAll(' ', '-'), trozos, saltos, cuentas };
});

const PERFILES: readonly (Perfil | null)[] = [
  null,
  ...VECES.flatMap((falta) => VECES.flatMap((vale) => VECES.map((fuera) => ({ falta, vale, fuera })))),
];
const SI_NO = [false, true] as const;
/** En el orden en que los prueba el programa. */
const PEDIDOS: readonly Pedido[] = SI_NO.flatMap((falta) =>
  SI_NO.flatMap((vale) => SI_NO.map((fuera) => ({ falta, vale, fuera }))),
);

describe('lo que está copiado del ejemplo', () => {
  it('es lo que hay grabado, perfil a perfil', () => {
    expect(grabados).toHaveLength(28);
    expect(
      Object.fromEntries(grabados.map(({ clave, trozos, saltos }) => [clave, [trozos, saltos]])),
    ).toEqual(GRABADO);
  });

  it.each(PERFILES.map((perfil) => [claveDe(perfil), perfil] as const))(
    'con el perfil «%s», los ocho pedidos dan los saltos y tocan las líneas que contó el procesador',
    (clave, perfil) => {
      const funcion = compilada(perfil);
      const cuentas = PEDIDOS.map((pedido) => {
        const camino = caminoDe(funcion, pedido);
        return `${saltosDe(camino)}/${lineasDeTodos(camino).length}`;
      });
      expect(cuentas.join(' ')).toBe(grabados.find((uno) => uno.clave === clave)?.cuentas);
    },
  );
});

describe('la función compilada', () => {
  it('sin perfil, los trozos van en el orden en que están escritos', () => {
    expect(compilada(null).trozos.map(({ zona }) => zona)).toEqual([
      ...['todos', 'falta', 'todos', 'vale', 'todos', 'fuera', 'todos'],
    ]);
  });

  it('un pedido corriente salta por encima de los tres', () => {
    const camino = caminoDe(compilada(null), CORRIENTE);
    expect(camino.map(({ salto }) => salto.cuando)).toEqual(['no-falta', 'no-vale', 'no-fuera', 'siempre']);
    expect(camino.map(mideTramo)).toEqual([19, 10, 8, 1]);
  });

  it('lo que el perfil dice que no pasa nunca va aparte, y lo que pasa a veces, no', () => {
    const { trozos } = compilada({ falta: 1, vale: 0, fuera: 0 });
    const donde = (zona: string): readonly string[] => [
      ...new Set(trozos.filter((trozo) => trozo.zona === zona).map(({ parte }) => parte)),
    ];
    expect([donde('falta'), donde('vale'), donde('fuera')]).toEqual([['seguida'], ['aparte'], ['aparte']]);
  });

  it('con el pedido que dice el perfil no se da ningún salto', () => {
    for (const perfil of PERFILES) {
      if (perfil === null) continue;
      const pedido = { falta: perfil.falta === 99, vale: perfil.vale === 99, fuera: perfil.fuera === 99 };
      expect([claveDe(perfil), saltosDe(caminoDe(compilada(perfil), pedido))]).toEqual([claveDe(perfil), 0]);
    }
  });

  it('con un perfil, la comparación del vale está dos veces, una para cuando faltan unidades', () => {
    /** Los saltos que miran el vale por los que se pasa, falte o no falte. */
    const miranElVale = (perfil: Perfil | null, falta: boolean): readonly string[] => [
      ...new Set(
        PEDIDOS.filter((pedido) => pedido.falta === falta).flatMap((pedido) =>
          caminoDe(compilada(perfil), pedido).flatMap(({ desde, salto }) =>
            compilada(perfil)
              .saltos.filter(({ detras, cuando }) => {
                const pasa = detras.byte > desde.byte && detras.byte <= salto.detras.byte;
                return cuando.endsWith('vale') && detras.parte === desde.parte && pasa;
              })
              .map(({ detras }) => `${detras.parte} ${String(detras.byte)}`),
          ),
        ),
      ),
    ];
    for (const perfil of PERFILES) {
      const [cuandoFaltan, cuandoNo] = [miranElVale(perfil, true), miranElVale(perfil, false)];
      expect([cuandoFaltan.length, cuandoNo.length]).toEqual([1, 1]);
      expect(cuandoFaltan[0] === cuandoNo[0]).toBe(perfil === null);
    }
  });

  it('cabe en cuatro líneas de la caché seguidas y dos aparte', () => {
    for (const perfil of PERFILES) {
      for (const { parte, byte, mide } of compilada(perfil).trozos) {
        expect(byte + mide).toBeLessThanOrEqual((parte === 'seguida' ? 4 : 2) * LINEA);
      }
    }
  });

  it('cuándo se da cada salto', () => {
    const conVale: Pedido = { ...CORRIENTE, vale: true };
    expect([seDa('vale', conVale), seDa('no-vale', conVale), seDa('siempre', conVale)]).toEqual([
      ...[true, false, true],
    ]);
    expect([seDa('fuera', conVale), seDa('no-fuera', conVale)]).toEqual([false, true]);
  });
});
