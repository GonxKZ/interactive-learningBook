import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { enLaEtapa } from '#dominio/laboratorios/lab02/canal/cauce.ts';
import { motorDeCanal } from '#dominio/laboratorios/lab02/canal/motor.ts';
import { ETAPAS } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import type { ConfiguracionDeCanal, EstadoDeCanal, Etapa } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import { atajosDe, huellas } from './geometria.ts';
import type { Huella } from './geometria.ts';
import { viajes } from './viajes.ts';

const registro = fc.constantFrom('t0', 't1', 't2', 'a0');
const instruccion = fc.oneof(
  fc.tuple(registro, fc.integer({ min: -9, max: 99 })).map(([rd, n]) => `li ${rd}, ${String(n)}`),
  fc.tuple(registro, registro, registro).map((tres) => `add ${tres.join(', ')}`),
  fc.tuple(registro, fc.constantFrom(0, 4, 8)).map(([rd, d]) => `lw ${rd}, ${String(d)}(s0)`),
  fc.tuple(registro, fc.constantFrom(0, 4, 8)).map(([rs, d]) => `sw ${rs}, ${String(d)}(s0)`),
  fc.tuple(registro, registro).map(([a, b]) => `beq ${a}, ${b}, fin`),
);
const configuracion: fc.Arbitrary<ConfiguracionDeCanal> = fc.record({
  programa: fc
    .array(instruccion, { minLength: 1, maxLength: 14 })
    .map((unas) => [...unas, 'fin:', 'nop'].join('\n')),
  datos: fc.constant([3, 5, 8]),
  registros: fc.constant([{ banco: 'x', numero: 8, valor: 0x2000 }] as const),
  segmentado: fc.boolean(),
  detectaRiesgos: fc.boolean(),
  adelantamiento: fc.boolean(),
  resolucionDeSalto: fc.constantFrom('id', 'ex', 'mem'),
  puertoUnicoDeMemoria: fc.boolean(),
  bancoEnDosMitades: fc.boolean(),
});

function historia(suya: ConfiguracionDeCanal): readonly EstadoDeCanal[] {
  const estados = [motorDeCanal.iniciar(suya)];
  for (let estado = estados[0]; estado !== undefined && estado.parada === null && estados.length < 80;) {
    estado = motorDeCanal.reducir(estado, { tipo: 'ciclo' }).estado;
    estados.push(estado);
  }
  return estados;
}

/** Lo que hay de verdad en una etapa, dicho como una huella. */
function ahoraEn({ etapas, burbujas }: EstadoDeCanal, etapa: Etapa): Huella {
  const ocupante = etapas[etapa];
  if (ocupante === null) return { clase: 'nada' };
  if (ocupante.tipo === 'instruccion') return { clase: 'instruccion', id: ocupante.id };
  const causa = burbujas.find(({ numero }) => numero === ocupante.numero)?.causa ?? 'datos';
  return { clase: 'burbuja', numero: ocupante.numero, causa };
}

describe('la huella', () => {
  test.prop([configuracion])('dice de cada ciclo pasado lo que había entonces en cada etapa', (suya) => {
    const estados = historia(suya);
    const ultimo = estados.at(-1);
    if (ultimo === undefined) return;
    for (const { ciclo, etapas } of huellas(ultimo, 16)) {
      const entonces = estados[ciclo];
      if (entonces === undefined) throw new Error(`No hay ciclo ${String(ciclo)}`);
      expect(etapas).toEqual(Object.fromEntries(ETAPAS.map((etapa) => [etapa, ahoraEn(entonces, etapa)])));
    }
  });
});

describe('lo que viaja', () => {
  test.prop([configuracion])('sale de algo que ya estaba y llega a algo que está', (suya) => {
    const estados = historia(suya);
    for (const [paso, estado] of estados.entries()) {
      const anterior = estados[paso - 1];
      if (anterior === undefined) continue;
      const { sucesos } = motorDeCanal.reducir(anterior, { tipo: 'ciclo' });
      for (const { desde, hacia } of viajes({ sucesos, anterior, estado })) {
        expect(
          motorDeCanal.examinar(estado, hacia),
          `llega a ${hacia} en el ciclo ${String(paso)}`,
        ).not.toBeNull();
        // Una palabra de la memoria que nadie había tocado aparece con el dato, sin viaje.
        if (!desde.startsWith('mem-'))
          expect(
            motorDeCanal.examinar(anterior, desde),
            `sale de ${desde} en el ciclo ${String(paso)}`,
          ).not.toBeNull();
      }
    }
  });

  test.prop([configuracion])('por los atajos llega todo lo que cuenta el motor, y una sola vez', (suya) => {
    const estados = historia(suya);
    const llegadas = estados.reduce((suma, estado) => suma + atajosDe(estado).length, 0);
    expect(llegadas).toBe(estados.at(-1)?.cuentas.atajos);
  });

  test.prop([configuracion])(
    'lo que llega por un atajo es de una instrucción que está en su etapa',
    (suya) => {
      for (const estado of historia(suya))
        for (const { llega, instruccion } of atajosDe(estado))
          expect(instruccion).toBe(`inst-${String(enLaEtapa(estado.etapas, llega)?.id)}`);
    },
  );
});
