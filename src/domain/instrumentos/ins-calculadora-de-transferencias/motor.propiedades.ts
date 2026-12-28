import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeTransferencias } from './instrumento.ts';
import { anchoDe, bytesDe, iniciar, lotesDe, reducir, siguiente } from './motor.ts';
import type { Configuracion, Enlace, Estado } from './tipos.ts';

const enlace: fc.Arbitrary<Enlace> = fc.record({
  generacion: fc.constantFrom(3 as const, 4 as const),
  carriles: fc.constantFrom(1 as const, 4 as const, 8 as const, 16 as const),
});

probarAccionesDelLector(
  mesaDeTransferencias,
  fc.record({ tipo: fc.constantFrom('copiar' as const, 'calcular' as const, 'esperar' as const) }),
);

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

const delCable = ({ ocupado }: Estado): number => ocupado.arranque + ocupado.viaje;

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

test.prop([configuracion])('lo apuntado suma lo mismo que lo que se ha contado aparte', (partida) => {
  const { envios, calculos, ocupado } = acabar(partida);
  const suma = (tiempos: readonly number[]): number => tiempos.reduce((total, uno) => total + uno, 0);
  expect({
    arranque: suma(envios.map(({ empezo, viaja }) => viaja - empezo)),
    viaje: suma(envios.map(({ viaja, acaba }) => acaba - viaja)),
    calculo: suma(calculos.map(({ empezo, acaba }) => acaba - empezo)),
  }).toEqual(ocupado);
  // Por el cable va un envío detrás de otro, y en la tarjeta, un cálculo detrás de otro.
  for (const tareas of [envios, calculos])
    for (const [i, { empezo }] of tareas.entries())
      expect(empezo).toBeGreaterThanOrEqual(tareas[i - 1]?.acaba ?? 0);
});

test.prop([configuracion])(
  'nunca se tarda menos que lo que necesita el cable, ni que el cálculo',
  (partida) => {
    const final = acabar(partida);
    const { momento, ocupado } = final;
    expect(ocupado.arranque).toBe(lotesDe(partida) * partida.arranque);
    expect(ocupado.viaje).toBeGreaterThanOrEqual(partida.total / anchoDe(partida.enlace));
    expect(momento).toBeGreaterThanOrEqual(Math.max(delCable(final), ocupado.calculo));
    expect(momento).toBeLessThanOrEqual(delCable(final) + ocupado.calculo);
  },
);

test.prop([configuracion])('por turnos, el tiempo es la suma, y solapar nunca lo empeora', (partida) => {
  const turnos = acabar({ ...partida, solapar: false });
  expect(turnos.momento).toBe(delCable(turnos) + turnos.ocupado.calculo);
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
