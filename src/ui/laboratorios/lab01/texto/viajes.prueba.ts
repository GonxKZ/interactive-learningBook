import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { CODIFICACIONES } from '#dominio/laboratorios/lab01/texto/codigos.ts';
import type { ConfiguracionDeTexto } from '#dominio/laboratorios/lab01/texto/estado.ts';
import { motorDeTexto } from '#dominio/laboratorios/lab01/texto/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { historia } from './_pruebas/historia.ts';
import { viajes } from './viajes.ts';

/** Lo que viaja en cada paso. */
const deCadaPaso = (configuracion: ConfiguracionDeTexto): readonly (readonly Viaje[])[] => {
  const pasos = historia(configuracion);
  return pasos.slice(1).map(({ estado, sucesos }, antes) => {
    const anterior = pasos[antes]?.estado;
    if (anterior === undefined) throw new Error('Falta el paso anterior');
    return viajes({ estado, sucesos, anterior });
  });
};
const contar = (configuracion: ConfiguracionDeTexto): readonly (readonly string[])[] =>
  deCadaPaso(configuracion).map((suyos) =>
    suyos.map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`),
  );

describe('lo que se mueve en cada paso', () => {
  it('una eñe se parte en dos sobres y vuelve a juntarse', () => {
    const pasos = contar({
      entrada: { clase: 'texto', texto: 'ñ' },
      lineas: [
        { clase: 'escribe', codificacion: 'utf-8' },
        { clase: 'lee', codificacion: 'utf-8', alFallar: 'parar' },
      ],
    });
    expect(pasos).toEqual([
      ['texto/punto-1 → bytes/byte-0/carga: 00011', 'texto/punto-1 → bytes/byte-1/carga: 110001'],
      ['bytes/byte-0/carga → lector/lleva: 00011'],
      ['bytes/byte-1/carga → lector/trozo-1: 110001'],
    ]);
  });

  it('en UTF-16 va el byte entero', () => {
    const [primero] = contar({
      entrada: { clase: 'texto', texto: 'ñ' },
      lineas: [{ clase: 'escribe', codificacion: 'utf-16-le' }],
    });
    expect(primero).toEqual(['texto/punto-1 → bytes/byte-0: f1', 'texto/punto-1 → bytes/byte-1: 00']);
  });

  it('una letra que en las frases del libro sería una marca viaja como la que es', () => {
    const pasos = contar({
      entrada: { clase: 'texto', texto: '*\\`a' },
      lineas: [
        { clase: 'escribe', codificacion: 'latin-1' },
        { clase: 'lee', codificacion: 'latin-1', alFallar: 'parar' },
      ],
    });
    expect(pasos.at(-1)?.filter((viaje) => viaje.startsWith('lector/'))).toEqual([
      'lector/trozo-1 → texto/punto-1: *',
      'lector/trozo-2 → texto/punto-2: \\',
      'lector/trozo-3 → texto/punto-3: `',
    ]);
  });

  test.prop([
    fc.oneof(
      fc.string({ unit: 'binary', maxLength: 8 }).map((texto) => ({ clase: 'texto', texto }) as const),
      fc
        .array(fc.integer({ min: 0, max: 255 }), { maxLength: 12 })
        .map((bytes) => ({ clase: 'bytes', bytes }) as const),
    ),
    fc.constantFrom(...CODIFICACIONES),
    fc.constantFrom(...CODIFICACIONES),
    fc.constantFrom('sustituir', 'parar'),
  ])('todo sale de una pieza que estaba y llega a una que está', (entrada, escrito, leido, alFallar) => {
    const lee = { clase: 'lee', codificacion: leido, alFallar } as const;
    const configuracion: ConfiguracionDeTexto = {
      entrada,
      lineas: entrada.clase === 'bytes' ? [lee] : [{ clase: 'escribe', codificacion: escrito }, lee],
    };
    const pasos = historia(configuracion);
    for (const [lugar, suyos] of deCadaPaso(configuracion).entries()) {
      const [anterior, estado] = [pasos[lugar]?.estado, pasos[lugar + 1]?.estado];
      if (anterior === undefined || estado === undefined) throw new Error('Falta un paso');
      for (const { desde, hacia, que, tramo } of suyos) {
        expect(motorDeTexto.examinar(anterior, desde)).not.toBeNull();
        expect(motorDeTexto.examinar(estado, hacia)).not.toBeNull();
        expect(que.trim()).not.toBe('');
        if (tramo !== undefined) expect(tramo[0]).toBeLessThan(tramo[1]);
      }
    }
  });
});
