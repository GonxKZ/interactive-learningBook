import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { ConfiguracionDeFlotante } from '#dominio/laboratorios/lab01/coma-flotante/estado.ts';
import { motorDeFlotante } from '#dominio/laboratorios/lab01/coma-flotante/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { configurar, historia } from './_pruebas/historia.ts';
import { viajes } from './viajes.ts';

const deCadaPaso = (configuracion: ConfiguracionDeFlotante): readonly (readonly Viaje[])[] => {
  const pasos = historia(configuracion);
  return pasos.slice(1).map(({ estado, sucesos }, antes) => {
    const anterior = pasos[antes]?.estado;
    if (anterior === undefined) throw new Error('Falta el paso anterior');
    return viajes({ estado, sucesos, anterior });
  });
};

describe('lo que se mueve en cada paso', () => {
  it('los operandos entran en el camino, y el resultado pasa por la regla antes de guardarse', () => {
    const pasos = deCadaPaso(configurar(['1.5', '2', '3.5'])).map((suyos) =>
      suyos.map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`),
    );
    expect(pasos).toEqual([
      ['var-a → camino/a: 1,5', 'var-b → camino/b: 2'],
      [],
      ['camino/a → camino/registro: a', 'camino/b → camino/registro: b'],
      [],
      [],
      ['camino/registro → regla/elegido: 3,5', 'regla/elegido → var-s: 3,5'],
      ['var-s → programa/linea-2: 3,5', 'var-c → programa/linea-2: 3,5'],
    ]);
  });

  test.prop([
    fc.float(),
    fc.float(),
    fc.constantFrom('sumar', 'restar', 'multiplicar', 'dividir'),
    fc.boolean(),
  ])('todo sale de una pieza que estaba y llega a una que está', (a, b, operacion, porDentro) => {
    const escribir = (uno: number): string =>
      Number.isFinite(uno) ? String(uno) : Number.isNaN(uno) ? 'NaN' : 'inf';
    const configuracion = configurar([escribir(a), escribir(b), '0'], {
      porDentro,
      lineas: [
        { clase: 'cuenta', en: 's', operacion, a: 'a', b: 'b' },
        { clase: 'copia', en: 't', de: 's' },
        { clase: 'compara', a: 't', b: 'c' },
      ],
    });
    const pasos = historia(configuracion);
    for (const [lugar, suyos] of deCadaPaso(configuracion).entries()) {
      const [anterior, estado] = [pasos[lugar]?.estado, pasos[lugar + 1]?.estado];
      if (anterior === undefined || estado === undefined) throw new Error('Falta un paso');
      for (const { desde, hacia, que } of suyos) {
        expect(motorDeFlotante.examinar(anterior, desde)).not.toBeNull();
        expect(motorDeFlotante.examinar(estado, hacia)).not.toBeNull();
        expect(que.trim()).not.toBe('');
      }
    }
  });
});
