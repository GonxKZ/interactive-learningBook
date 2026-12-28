import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { cuestaDeMas, MAS_NIVELES, seAhorra } from './cuenta.ts';
import { costeDeLanzar, cuantas, TANDA, ventaja } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.constantFrom(
  { tipo: 'seguir' } as const,
  { tipo: 'fallar' } as const,
);
probarAccionesDelLector(costeDeLanzar, accion);

const configuracion = fc.record({
  niveles: fc.integer({ min: 1, max: MAS_NIVELES }),
  fallaCada: fc.constantFrom(0, 1, 7, 100, 250, 1000),
});

test.prop([configuracion, fc.array(accion, { maxLength: 30 })])(
  'la ventaja es lo que ahorran las buenas menos lo que cuestan las malas, y no se pierde ninguna llamada',
  (inicial, acciones) => {
    const { motor } = costeDeLanzar;
    const estado = acciones.reduce(
      (actual, una) => motor.reducir(actual, una).estado,
      motor.iniciar(inicial),
    );
    const { bien, mal } = cuantas(estado);
    const tandas = acciones.filter(({ tipo }) => tipo === 'seguir').length;
    const puestos = acciones.length - tandas;
    expect(bien + mal).toBe(TANDA * tandas + puestos);
    expect(mal - puestos).toBe(
      inicial.fallaCada === 0 ? 0 : Math.floor((TANDA * tandas) / inicial.fallaCada),
    );
    expect(ventaja(estado)).toBe(bien * seAhorra(inicial.niveles) - mal * cuestaDeMas(inicial.niveles));
  },
);
