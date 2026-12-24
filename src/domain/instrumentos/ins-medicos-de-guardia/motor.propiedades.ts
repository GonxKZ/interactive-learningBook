import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosMedicos } from './instrumento.ts';
import type { Estado, Protocolo } from './motor.ts';
import { deGuardia, MEDICOS, motor, pasoDe } from './motor.ts';

probarAccionesDelLector(
  mesaDeLosMedicos,
  fc.record({ tipo: fc.constant('seguir' as const), quien: fc.constantFrom(...MEDICOS) }),
);

/** Cómo acaban todas las maneras de mezclar los pasos de los dos. */
function finales(estado: Estado): readonly Estado[] {
  const pueden = MEDICOS.filter((quien) => pasoDe(estado, quien) !== null);
  return pueden.length === 0
    ? [estado]
    : pueden.flatMap((quien) => finales(motor.reducir(estado, { tipo: 'seguir', quien }).estado));
}

const todos = (protocolo: Protocolo): readonly Estado[] => finales(motor.iniciar({ protocolo, orden: [] }));

describe('todas las mezclas de los médicos', () => {
  it('con solo la foto, si coinciden se quedan sin nadie de guardia', () => {
    const acaban = todos('foto');
    const vacias = acaban.filter(({ cuadro }) => deGuardia(cuadro) === 0);
    // Las dos que faltan son las que van en serie, con un paso menos porque el segundo no escribe.
    expect([vacias.length, acaban.length]).toEqual([68, 70]);
  });
  it('con las flechas libra siempre uno, y nunca caen los dos', () => {
    for (const { cuadro, transacciones } of todos('flechas')) {
      expect(deGuardia(cuadro)).toBe(1);
      const caen = MEDICOS.filter((quien) => transacciones[quien].acaba?.como === 'aborta');
      expect(caen.length).toBeLessThanOrEqual(1);
    }
  });
  it('cuando cae uno se ven las dos flechas, y en el paso siguiente ya no cuentan', () => {
    const cae = ({ transacciones }: Estado): boolean =>
      MEDICOS.some((quien) => transacciones[quien].acaba?.como === 'aborta');
    const seguir = (estado: Estado): void => {
      for (const quien of MEDICOS.filter((cual) => pasoDe(estado, cual) !== null)) {
        const despues = motor.reducir(estado, { tipo: 'seguir', quien }).estado;
        if (cae(despues)) expect(despues.noVieron).toHaveLength(cae(estado) ? 0 : 2);
        seguir(despues);
      }
    };
    expect.hasAssertions();
    seguir(motor.iniciar({ protocolo: 'flechas', orden: [] }));
  });
});
