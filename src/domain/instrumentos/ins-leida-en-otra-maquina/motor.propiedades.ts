import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { leidaEnOtraMaquina } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';
import type { IdMaquina } from './maquinas.ts';

const { motor } = leidaEnOtraMaquina;
const maquina = fc.constantFrom<IdMaquina>('x86-64', 'aarch64', 'i386', 's390x');

probarAccionesDelLector(
  leidaEnOtraMaquina,
  fc.oneof(
    fc.constant<Accion>({ tipo: 'avanzar' }),
    maquina.map((cual): Accion => ({ tipo: 'leer-con', maquina: cual })),
  ),
);

const hastaElFinal = (inicial: Estado): Estado => {
  let estado = inicial;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
};

test.prop([maquina, maquina, maquina, fc.constantFrom('volcada' as const, 'campo-a-campo' as const)])(
  'cambiar de lector a mitad da lo mismo que haber empezado con él',
  (escribe, primero, segundo, manera) => {
    const cambiado = motor.reducir(hastaElFinal(motor.iniciar({ escribe, lee: primero, manera })), {
      tipo: 'leer-con',
      maquina: segundo,
    }).estado;
    expect(hastaElFinal(cambiado)).toEqual(hastaElFinal(motor.iniciar({ escribe, lee: segundo, manera })));
  },
);

test.prop([maquina, maquina])('campo a campo llega entera de cualquiera a cualquiera', (escribe, lee) => {
  const { lecturas } = hastaElFinal(motor.iniciar({ escribe, lee, manera: 'campo-a-campo' }));
  expect(lecturas.map(({ bien }) => bien)).toEqual([true, true, true]);
});
