/** Lo que se cumple en cualquier plan, sea cual sea la máquina de las dos que se conocen. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { JUGUETE } from './_pruebas/juguete.ts';
import { carrilMasOcupado, delProcesador, unoTrasOtro } from './cuentas.ts';
import { MEDIDAS } from './medidas.ts';
import { ajustar } from './programa.ts';
import type { Plan } from './programa.ts';
import { acabo, avanzar, cuantoTarda, ejecutar, empezar, empezo, proximo } from './simulacion.ts';

const planes: fc.Arbitrary<Plan> = fc
  .record({
    memoria: fc.constantFrom('fijada', 'paginable'),
    bytes: fc.integer({ min: 1, max: 2 ** 23 }),
    trozos: fc.integer({ min: 1, max: 10 }),
    streams: fc.array(fc.integer({ min: 1, max: 8 }), { maxLength: 10 }),
    calculo: fc.constantFrom('ligero', 'pesado'),
    espera: fc.constantFrom('al-final', 'cada-trozo', 'por-evento', 'ninguna'),
    usar: fc.boolean(),
  })
  .map((plan) => ajustar({ ...plan, memoria: plan.memoria, calculo: plan.calculo, espera: plan.espera }));

/** La máquina de juguete tiene tramos de 10 000 bytes: con ella, planes pequeños. */
const casos = fc.oneof(
  planes.map((plan) => ({ plan, medidas: MEDIDAS })),
  planes.map((plan) => ({ plan: ajustar({ ...plan, bytes: plan.bytes / 64 }), medidas: JUGUETE })),
);

describe('en cualquier plan', () => {
  test.prop([casos])('el programa acaba con todo hecho y cada resultado en su sitio', ({ plan, medidas }) => {
    const final = ejecutar(empezar(plan, medidas), medidas);
    expect(final.operaciones.every((una) => acabo(una) !== null)).toBe(true);
    expect(final.usos).toHaveLength(plan.usar ? plan.trozos : 0);
    if (plan.espera !== 'ninguna') expect(final.usos.every(({ aTiempo }) => aTiempo)).toBe(true);
  });

  test.prop([casos])('el reloj nunca retrocede', ({ plan, medidas }) => {
    let estado = empezar(plan, medidas);
    for (let cual = proximo(estado, medidas); cual !== null; cual = proximo(estado, medidas)) {
      const despues = avanzar(estado, cual, medidas);
      expect(despues.estado.ahora).toBeGreaterThanOrEqual(estado.ahora);
      expect(despues.sucesos.length).toBeGreaterThan(0);
      estado = despues.estado;
    }
  });

  test.prop([casos])('el total no baja del motor más ocupado', ({ plan, medidas }) => {
    const final = ejecutar(empezar(plan, medidas), medidas);
    expect(final.ahora).toBeGreaterThanOrEqual(carrilMasOcupado(final) - 1e-3);
  });

  test.prop([casos])(
    'con un solo stream no se solapa nada: el total llega a la suma',
    ({ plan, medidas }) => {
      const seguido = { ...plan, streams: plan.streams.map(() => 1) };
      const final = ejecutar(empezar(seguido, medidas), medidas);
      expect(final.ahora).toBeGreaterThanOrEqual(unoTrasOtro(final) - 1e-3);
    },
  );

  test.prop([casos])('los ratos del procesador cubren todo el tiempo, sin huecos', ({ plan, medidas }) => {
    const final = ejecutar(empezar(plan, medidas), medidas);
    const suma = Object.values(delProcesador(final)).reduce((a, b) => a + b, 0);
    expect(suma).toBeCloseTo(final.ahora, 2);
  });

  test.prop([casos])(
    'cada tramo entra en el búfer antes de subir y sale de él después de bajar',
    ({ plan, medidas }) => {
      const { operaciones } = ejecutar(empezar({ ...plan, memoria: 'paginable' }, medidas), medidas);
      for (const { fase, tramos } of operaciones) {
        for (const { bufer, motor } of tramos) {
          if (fase === 'ida') expect(bufer?.hasta).toBeLessThanOrEqual(motor?.desde ?? -1);
          if (fase === 'vuelta') expect(motor?.hasta).toBeLessThanOrEqual(bufer?.desde ?? -1);
          if (fase === 'calculo') expect(bufer).toBeNull();
        }
      }
    },
  );

  test.prop([casos])('nunca hay más tramos en los búferes que búferes', ({ plan, medidas }) => {
    const { operaciones } = ejecutar(empezar({ ...plan, memoria: 'paginable' }, medidas), medidas);
    for (const { fase, tramos } of operaciones) {
      if (fase === 'calculo') continue;
      tramos.forEach((tramo, i) => {
        const anterior = tramos[i - medidas.escondida.buferes];
        if (anterior === undefined) return;
        const [entra, sale] =
          fase === 'ida'
            ? [tramo.bufer?.desde, anterior.motor?.hasta]
            : [tramo.motor?.desde, anterior.bufer?.hasta];
        expect(entra).toBeGreaterThanOrEqual(sale ?? Infinity);
      });
    }
  });

  test.prop([casos])('una copia más grande nunca tarda menos', ({ plan, medidas }) => {
    const uno = { ...plan, trozos: 1, streams: [1] };
    expect(cuantoTarda(ajustar({ ...uno, bytes: uno.bytes * 2 }), medidas)).toBeGreaterThanOrEqual(
      cuantoTarda(uno, medidas),
    );
  });

  test.prop([casos])(
    'las órdenes de un stream empiezan en el orden en que se encolaron',
    ({ plan, medidas }) => {
      const { operaciones } = ejecutar(empezar(plan, medidas), medidas);
      for (const stream of new Set(plan.streams)) {
        const inicios = operaciones.filter((una) => una.stream === stream).map((una) => empezo(una) ?? -1);
        expect(inicios).toEqual([...inicios].sort((a, b) => a - b));
      }
    },
  );
});
