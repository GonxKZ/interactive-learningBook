import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { colocar, sinUsar, TIPOS } from './clase.ts';
import type { Miembro } from './clase.ts';
import { insDisposicionDeUnaClase } from './instrumento.ts';
import type { Accion } from './motor.ts';

const nombre = fc.constantFrom('viva', 'x', 'luz', 'azar', 'van', 'id');
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('seguir' as const) }),
  fc.record({ tipo: fc.constantFrom('subir', 'otro-tipo', 'alternar'), miembro: nombre }),
);
probarAccionesDelLector(insDisposicionDeUnaClase, accion);

const MIDEN = { bool: 1, short: 2, int: 4, double: 8 } as const;
const corriente = fc.constantFrom('bool', 'short', 'int', 'double');
const conNombre = <T>(lista: readonly T[]): readonly (T & { readonly nombre: string })[] =>
  lista.map((uno, i) => ({ ...uno, nombre: `m${i}` }));

test.prop([fc.array(fc.record({ tipo: corriente }), { minLength: 1, maxLength: 8 })])(
  'de mayor a menor no queda ningún hueco en medio, y es lo menos que puede medir',
  (sinNombre) => {
    const datos = sinNombre.reduce((suma, { tipo }) => suma + MIDEN[tipo], 0);
    const mayor = Math.max(...sinNombre.map(({ tipo }) => MIDEN[tipo]));
    const ordenados = conNombre(sinNombre.toSorted((uno, otro) => MIDEN[otro.tipo] - MIDEN[uno.tipo]));
    const objeto = colocar(ordenados, ordenados.length, true);
    expect(objeto.ocupa).toBe(datos);
    expect(objeto.mide).toBe(Math.ceil(datos / mayor) * mayor);
    const comoSalgan = conNombre(sinNombre);
    expect(colocar(comoSalgan, comoSalgan.length, true).mide).toBeGreaterThanOrEqual(objeto.mide ?? 0);
  },
);

const cualquiera: fc.Arbitrary<Omit<Miembro, 'nombre'>> = fc.oneof(
  fc.record({ tipo: fc.constantFrom(...TIPOS) }),
  fc.record({ tipo: corriente, estatico: fc.constant(true as const) }),
  fc.record({ tipo: fc.constant('Vacia' as const), sinSitio: fc.constant(true as const) }),
);

test.prop([fc.array(cualquiera, { minLength: 1, maxLength: 7 })])(
  'los estáticos no cuentan: sin ellos la clase mide lo mismo',
  (sinNombre) => {
    const miembros = conNombre(sinNombre);
    const deObjeto = miembros.filter(({ estatico }) => estatico !== true);
    const [con, sin] = [colocar(miembros, miembros.length, true), colocar(deObjeto, deObjeto.length, true)];
    expect(con).toEqual(sin);
    if (deObjeto.length > 0) expect(sinUsar(con)).toBeLessThan(con.mide ?? 0);
  },
);
