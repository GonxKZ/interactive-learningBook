import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { camposDeBits } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { cabenEn, leer } from './palabra.ts';

const { motor, escenarios } = camposDeBits;

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('avanzar' as const), hilo: fc.integer({ min: -1, max: 3 }) }),
  fc.record({
    tipo: fc.constant('poner' as const),
    campo: fc.constantFrom('x', 'y', 'z', 'par', 'vueltas', 'otro'),
    valor: fc.oneof(fc.nat(), fc.constantFrom(-1, 0.5, 2 ** 33)),
  }),
);

probarAccionesDelLector(camposDeBits, accion);

const dosHilos = escenarios.find(({ id }) => id === 'dos-hilos');

test.prop([fc.array(fc.boolean(), { minLength: 8, maxLength: 8 })])(
  'con dos hilos se pierde una escritura si y solo si los dos han traído la palabra antes de que nadie guarde',
  (turnos) => {
    if (dosHilos === undefined) throw new Error('falta la escena');
    let estado = motor.iniciar(dosHilos.configuracion);
    let juntos = false;
    for (const segundo of [...turnos, ...turnos.map((turno) => !turno), ...turnos]) {
      estado = motor.reducir(estado, { tipo: 'avanzar', hilo: segundo ? 1 : 0 }).estado;
      juntos ||= estado.hilos.every(({ hechos }) => hechos >= 1 && hechos < 4);
    }
    for (const { hechos } of estado.hilos) expect(hechos).toBe(4);
    const finales = estado.campos.map((campo) => leer(estado.memoria[campo.palabra] ?? 0, campo));
    expect(finales.join() === '1,42').toBe(!juntos);
  },
);

const libre = escenarios.find(({ id }) => id === 'libre');

test.prop([fc.oneof(fc.integer(), fc.bigInt()), fc.constantFrom('x', 'y', 'z')])(
  'poner un entero deja en el campo sus bits de menos peso, y los otros dos como estaban',
  (valor, nombre) => {
    if (libre === undefined) throw new Error('falta la escena');
    const antes = motor.iniciar(libre.configuracion);
    const { estado } = motor.reducir(antes, { tipo: 'poner', campo: nombre, valor });
    for (const campo of estado.campos) {
      const era = leer(antes.memoria[campo.palabra] ?? 0, campo);
      const esperado =
        campo.nombre === nombre ? Number(BigInt.asUintN(Math.log2(cabenEn(campo)), BigInt(valor))) : era;
      expect(leer(estado.memoria[campo.palabra] ?? 0, campo)).toBe(esperado);
    }
  },
);
