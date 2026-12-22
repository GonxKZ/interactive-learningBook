import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeTransferencias } from './instrumento.ts';
import { anchoDe, bytesDe, iniciar, lotesDe, reducir, siguiente } from './motor.ts';
import type { Accion, Configuracion, Enlace, Estado } from './tipos.ts';

const enlace: fc.Arbitrary<Enlace> = fc.record({
  generacion: fc.constantFrom(3 as const, 4 as const),
  carriles: fc.constantFrom(1 as const, 4 as const, 8 as const, 16 as const),
});

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constantFrom('copiar' as const, 'calcular' as const, 'esperar' as const) }),
  fc.record({ tipo: fc.constant('repartir' as const), lote: fc.integer({ min: -1, max: 2 ** 25 }) }),
  fc.record({ tipo: fc.constant('cambiar-enlace' as const), enlace }),
  fc.record({ tipo: fc.constant('cambiar-solape' as const), solapar: fc.boolean() }),
);

probarAccionesDelLector(mesaDeTransferencias, accion);

const configuracion: fc.Arbitrary<Configuracion> = fc
  .record({
    total: fc.integer({ min: 1, max: 10_000_000 }),
    lotes: fc.integer({ min: 1, max: 40 }),
    enlace,
    arranque: fc.integer({ min: 0, max: 50_000 }),
    calculo: fc.oneof(fc.constant(null), fc.integer({ min: 1, max: 100 })),
    solapar: fc.boolean(),
  })
  .map(({ lotes, ...resto }) => ({ ...resto, lote: Math.max(1, Math.ceil(resto.total / lotes)) }));

function acabar(partida: Configuracion): Estado {
  let estado = iniciar(partida);
  for (let turno = siguiente(estado); turno !== null; turno = siguiente(estado)) {
    estado = reducir(estado, turno).estado;
  }
  return estado;
}

test.prop([configuracion])('llegan todos los bytes, y se calcula con todos', (partida) => {
  const final = acabar(partida);
  const lotes = lotesDe(partida);
  expect(final.copiados).toBe(lotes);
  expect(final.calculados).toBe(partida.calculo === null ? 0 : lotes);
  const bytes = Array.from({ length: lotes }, (_, i) => bytesDe(partida, i + 1));
  expect(bytes.reduce((suma, b) => suma + b, 0)).toBe(partida.total);
  expect(Math.min(...bytes)).toBeGreaterThan(0);
});

test.prop([configuracion])(
  'nunca se tarda menos que lo que necesita el cable, ni que el cálculo',
  (partida) => {
    const { momento, ocupado } = acabar(partida);
    expect(momento).toBeGreaterThanOrEqual(partida.total / anchoDe(partida.enlace));
    expect(momento).toBeGreaterThanOrEqual(Math.max(ocupado.cable, ocupado.calculo));
    expect(momento).toBeLessThanOrEqual(ocupado.cable + ocupado.calculo);
  },
);

test.prop([configuracion])('por turnos, el tiempo es la suma, y solapar nunca lo empeora', (partida) => {
  const turnos = acabar({ ...partida, solapar: false });
  expect(turnos.momento).toBe(turnos.ocupado.cable + turnos.ocupado.calculo);
  const aLaVez = acabar({ ...partida, solapar: true });
  expect(aLaVez.momento).toBeLessThanOrEqual(turnos.momento);
  expect(aLaVez.momento).toBeGreaterThanOrEqual(turnos.momento / 2);
});

test.prop([configuracion])('con más carriles nunca se tarda más', (partida) => {
  const tiempos = ([1, 4, 8, 16] as const).map(
    (carriles) => acabar({ ...partida, enlace: { ...partida.enlace, carriles } }).momento,
  );
  expect(tiempos).toEqual(tiempos.toSorted((a, b) => b - a));
});
