import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { cabe, CLASES } from './apunte.ts';
import { mesaDeEspecularYVolver } from './instrumento.ts';
import { motor, PRECIOS } from './motor.ts';

const clase = fc.constantFrom(...CLASES);

probarAccionesDelLector(mesaDeEspecularYVolver, fc.record({ tipo: fc.constant('llama' as const), clase }));

test.prop([fc.array(clase, { maxLength: 60 }), fc.integer({ min: 1, max: 12 })])(
  'la historia cuenta quién hizo cada llamada, y nunca se vuelve atrás más de dos veces',
  (clases, umbral) => {
    const { historia, vueltas } = clases.reduce(
      (estado, suya) => motor.reducir(estado, { tipo: 'llama', clase: suya }).estado,
      motor.iniciar({ cola: [], umbral }),
    );
    expect(historia.map((una) => una.clase)).toEqual(clases);
    for (const [lugar, { como, suponia, compila, clase: suya, gastado }] of historia.entries()) {
      const cabia = suponia !== null && cabe(suya, suponia);
      expect(cabia).toBe(como === 'con-guardas' || como === 'general');
      expect(como === 'vuelve').toBe(suponia !== null && !cabia);
      // Una llamada cuesta lo suyo, y lo de compilar o volver si le ha tocado.
      const cuesta =
        { interpreta: PRECIOS.interpretar, 'con-guardas': PRECIOS.conGuardas, general: PRECIOS.general }[
          como === 'vuelve' ? 'interpreta' : como
        ] +
        (como === 'vuelve' ? PRECIOS.volver : 0) +
        (compila ? PRECIOS.compilar : 0);
      expect(gastado - (historia[lugar - 1]?.gastado ?? 0)).toBe(cuesta);
    }
    // El apunte solo se ensancha, y tiene tres escalones: enteros, números y cualquier cosa.
    expect(vueltas).toBeLessThanOrEqual(2);
  },
);
