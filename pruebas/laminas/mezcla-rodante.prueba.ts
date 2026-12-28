/** La hoja nueva tiene que salir de mezclar de verdad, y lo que espera en C₀, de por dónde va el cursor. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ESPERAN,
  estadoDelPaso,
  montaje,
  REPOSO,
  TROZOS,
} from '../../contenido/laminas/lam-mezcla-rodante/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-mezcla-rodante/montaje.ts';
import {
  CUENTAS,
  HOJAS,
  MEZCLADAS,
  POR_HOJA,
  PRIMERA,
  salenDe,
  TRAMO,
  VIEJA,
} from '../../contenido/laminas/lam-mezcla-rodante/mezcla.ts';
import lamina from '../../contenido/laminas/lam-mezcla-rodante/lamina.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const capitulo = readFileSync('contenido/v7/arboles-lsm.mdx', 'utf8');
const solidosDe = (estado: Estado): readonly Solido[] => montaje(estado).solidos;
const cuantos = (estado: Estado, empieza: string): number =>
  solidosDe(estado).filter(({ id }) => id.startsWith(empieza)).length;
const fichas = (estado: Estado, cajon: string): number =>
  solidosDe(estado).find(({ id }) => id === `${cajon}/fichas`)?.copias?.cuantas[0] ?? 0;
const paso = (recorrido: string, cual: number): Estado => estadoDelPaso(recorrido, cual);
const media = (cuentas: readonly number[]): number => cuentas.reduce((a, b) => a + b, 0) / cuentas.length;

describe('lam-mezcla-rodante', () => {
  it('una hoja lleva las cuentas que salen de los datos del banco', () => {
    expect(capitulo).toContain('576 millones de entradas de 16 bytes');
    expect(capitulo).toContain('cien millones de cuentas');
    expect(Math.floor(POR_HOJA / (576e6 / 100e6))).toBe(CUENTAS);
    for (const cuenta of [...VIEJA, ...TRAMO]) {
      expect(cuenta).toBeGreaterThanOrEqual(PRIMERA);
      expect(cuenta).toBeLessThan(PRIMERA + CUENTAS);
    }
  });

  it('la mezcla está en orden, no pierde ninguna, y lo nuevo va detrás de lo viejo de su cuenta', () => {
    expect(MEZCLADAS).toHaveLength(VIEJA.length + TRAMO.length);
    for (const [i, { cuenta, nueva }] of MEZCLADAS.entries()) {
      const antes = MEZCLADAS[i - 1];
      if (antes === undefined) continue;
      expect(antes.cuenta).toBeLessThanOrEqual(cuenta);
      if (antes.cuenta === cuenta) expect(antes.nueva && !nueva).toBe(false);
    }
  });

  it('la hoja nueva se llena entera, y las nuevas son las que ha puesto la mezcla', () => {
    const caben = MEZCLADAS.slice(0, POR_HOJA).filter(({ nueva }) => nueva).length;
    expect(caben).toBeGreaterThanOrEqual(8);
    expect(cuantos(REPOSO, 'nueva/nuevas/')).toBe(caben);
    const rejilla = solidosDe(REPOSO).filter(({ id }) => id.startsWith('nueva/viejas/'));
    expect(rejilla.reduce((suma, { copias }) => suma + (copias?.cuantas[0] ?? 1), 0)).toBe(POR_HOJA);
    expect(cuantos(paso('un-paso', 2), 'nueva/nuevas/')).toBe(0);
    expect(cuantos(paso('un-paso', 3), 'nueva/nuevas/')).toBe(caben);
  });

  it('donde más espera es justo delante del cursor, y donde menos, justo detrás', () => {
    const cursor = TROZOS / 2;
    expect(ESPERAN[cursor]).toBe(TRAMO.length);
    expect(Math.max(...ESPERAN)).toBe(TRAMO.length);
    const [delante, detras] = [
      media(ESPERAN.slice(cursor, cursor + 12)),
      media(ESPERAN.slice(cursor - 12, cursor)),
    ];
    expect(delante).toBeGreaterThan(8);
    expect(detras).toBeLessThan(2);
    // En las dos puntas hace lo mismo que pasó: acaba una vuelta y empieza la otra.
    expect(Math.abs(media(ESPERAN.slice(0, 8)) - media(ESPERAN.slice(-8)))).toBeLessThan(1.2);
  });

  it('cada bolita son las filas que dice la lámina', () => {
    const hojasPorTrozo = (24 * HOJAS) / TROZOS;
    expect(Math.round((hojasPorTrozo * TRAMO.length) / (ESPERAN[TROZOS / 2] ?? 0))).toBe(17);
    expect(lamina.omite.join(' ')).toContain('cada bolita son unas diecisiete filas');
  });

  it('las hojas cuadran: con las diez de C₀ salen algunas más de las que entran', () => {
    expect(fichas(REPOSO, 'se-vacia') + 1).toBe(HOJAS / 2);
    expect(fichas(REPOSO, 'se-llena')).toBe(salenDe(HOJAS / 2));
    expect(salenDe(HOJAS)).toBeGreaterThan(HOJAS);
  });

  it('el tramo se va de C₀ al acabar el paso, y el bloque se escribe cuando está lleno', () => {
    expect([3, 4].map((cual) => cuantos(paso('un-paso', cual), 'c0/tramo'))).toEqual([1, 0]);
    const ultimo = (cual: number): number => cuantos(paso('un-bloque', cual), 'nuevo/0');
    expect([1, 2, 3, 4].map(ultimo).map((hay) => hay > 0)).toEqual([false, false, true, true]);
  });
});
