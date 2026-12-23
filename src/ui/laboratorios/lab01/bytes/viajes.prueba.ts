import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { ConfiguracionDeBytes } from '#dominio/laboratorios/lab01/bytes/estado.ts';
import { motorDeBytes } from '#dominio/laboratorios/lab01/bytes/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { CON_CALMA, configurar, historia, unNumero, PLAZO } from './_pruebas/historia.ts';
import { viajes } from './viajes.ts';

const deCadaPaso = (configuracion: ConfiguracionDeBytes): readonly (readonly Viaje[])[] => {
  const pasos = historia(configuracion);
  return pasos.slice(1).map(({ estado, sucesos }, antes) => {
    const anterior = pasos[antes]?.estado;
    if (anterior === undefined) throw new Error('Falta el paso anterior');
    return viajes({ estado, sucesos, anterior });
  });
};
const escritos = (configuracion: ConfiguracionDeBytes): readonly (readonly string[])[] =>
  deCadaPaso(configuracion).map((suyos) =>
    suyos.map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`),
  );

describe('lo que se mueve en cada paso', () => {
  it('una little-endian empieza por el byte que menos pesa, y una big-endian por el que más', () => {
    const elPrimero = (orden: 'little' | 'big') => escritos(configurar(orden, ...unNumero(0)))[1];
    expect(elPrimero('little')).toEqual(['var-x/byte-0 → memoria/byte-0: 67']);
    expect(elPrimero('big')).toEqual(['var-x/byte-3 → memoria/byte-0: 01']);
  });

  it('`htons` cambia de sitio los dos bytes, salvo en una big-endian', () => {
    const conHtons = (orden: 'little' | 'big') =>
      escritos(
        configurar(
          orden,
          { clase: 'declara', nombre: 'puerto', tipo: 'uint16_t', texto: '80' },
          { clase: 'a-red', nombre: 'puerto' },
        ),
      )[1];
    expect(conHtons('little')).toEqual([
      'var-puerto/byte-0 → var-puerto/byte-1: 50',
      'var-puerto/byte-1 → var-puerto/byte-0: 00',
    ]);
    expect(conHtons('big')).toEqual([]);
  });

  test.prop(
    [fc.constantFrom('little', 'big'), fc.nat({ max: 12 }), fc.nat({ max: 12 }), fc.boolean()],
    CON_CALMA,
  )(
    'todo sale de una pieza que estaba y llega a una que está',
    (orden, en, desde, aMano) => {
      const configuracion = configurar(
        orden,
        ...unNumero(en),
        { clase: 'copia', en: desde, bytes: [1, 2, 3] },
        {
          clase: 'lee',
          nombre: 'y',
          tipo: 'uint32_t',
          en: desde,
          como: aMano ? 'primero-el-mas' : 'puntero',
        },
      );
      const pasos = historia(configuracion);
      for (const [lugar, suyos] of deCadaPaso(configuracion).entries()) {
        const [anterior, estado] = [pasos[lugar]?.estado, pasos[lugar + 1]?.estado];
        if (anterior === undefined || estado === undefined) throw new Error('Falta un paso');
        expect(suyos.length).toBeGreaterThan(0);
        for (const viaje of suyos) {
          expect(motorDeBytes.examinar(anterior, viaje.desde)).not.toBeNull();
          expect(motorDeBytes.examinar(estado, viaje.hacia)).not.toBeNull();
        }
      }
    },
    PLAZO,
  );
});
