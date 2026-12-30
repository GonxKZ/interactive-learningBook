import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { insEstadosDeUnaCorutina } from './instrumento.ts';
import { DATOS, motor, paradasDe, resumesDe } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constantFrom('llamar', 'seguir', 'resume', 'destroy') }),
  fc.record({ tipo: fc.constant('llega' as const), dato: fc.constantFrom(...DATOS) }),
);
probarAccionesDelLector(insEstadosDeUnaCorutina, accion);

const configuracion: fc.Arbitrary<Configuracion> = fc.record({
  cuerpo: fc.constant('espera' as const),
  seParaAlEmpezar: fc.boolean(),
  devuelve: fc.constantFrom('void', 'bool', 'mango'),
});
const seguirHastaElFinal = (estado: Estado): Estado => {
  const siguiente = motor.siguiente(estado);
  return siguiente === null ? estado : seguirHastaElFinal(motor.reducir(estado, siguiente).estado);
};

test.prop([configuracion, fc.array(accion, { maxLength: 30 })])(
  'haga lo que haga el lector, si se la destruye al final ha pasado por todos los sitios',
  (de, acciones) => {
    const estado = acciones.reduce((ahora, una) => motor.reducir(ahora, una).estado, motor.iniciar(de));
    const final = seguirHastaElFinal(estado);
    const pasados = DATOS.every((dato) => final.contestado[dato].resume !== null);
    if (final.fin === 'entera') expect(pasados).toBe(true);
    expect(paradasDe(final)).toBeGreaterThanOrEqual(resumesDe(final));
  },
);

test.prop([configuracion, fc.nat({ max: 20 }), fc.constantFrom(...DATOS)])(
  'si `await_suspend` vuelve a mirar, un dato no la deja dormida llegue cuando llegue',
  (de, paso, dato) => {
    let estado = motor.iniciar({ ...de, devuelve: 'bool' });
    for (let i = 0; i < paso; i++) {
      const accionDeOficio = motor.siguiente(estado);
      if (accionDeOficio === null) break;
      ({ estado } = motor.reducir(estado, accionDeOficio));
    }
    const final = seguirHastaElFinal(motor.reducir(estado, { tipo: 'llega', dato }).estado);
    expect(final.fin).toBe('entera');
    expect(final.contestado[dato].resume).toBe(dato === 1 ? 40 : 2);
  },
);
