import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { rango } from '../comun/numeros.ts';
import {
  ESTRATEGIAS,
  casillasDe,
  construir,
  contenido,
  cuantosHay,
  cubre,
  despuesDe,
  normalizar,
  pendienteEncima,
  sumar,
  sumasDe,
} from './modelo.ts';
import type { EstadoDeIntervalos, Operacion } from './modelo.ts';
import { aplicarPlan, motivoParaNoHacer, planear } from './planes.ts';

const operacion: fc.Arbitrary<Operacion> = fc.record({
  tipo: fc.constantFrom('preguntar' as const, 'anadir' as const),
  desde: fc.integer({ min: 1, max: 32 }),
  hasta: fc.integer({ min: 1, max: 32 }),
  cuanto: fc.integer({ min: -3, max: 3 }),
});
const inicial = fc.oneof(
  fc.array(fc.integer({ min: -20, max: 20 }), { maxLength: 8 }),
  fc.array(fc.integer({ min: -20, max: 20 }), { minLength: 9, maxLength: 32 }),
);

/** Lo que guarda cada casilla más lo que le deben las notas de encima. */
const conLoQueSeDebe = (estado: EstadoDeIntervalos): readonly number[] =>
  rango(0, casillasDe(estado.forma)).map((casilla) => {
    const suyos = cubre(estado.forma, casilla);
    const debe = suyos === null ? 0 : pendienteEncima(estado, casilla) * cuantosHay(suyos);
    return contenido(estado, casilla) + debe;
  });

describe.each(ESTRATEGIAS)('guardado como %s', (estrategia) => {
  test.prop([inicial, fc.array(operacion, { maxLength: 25 })])(
    'contesta lo mismo que una lista corriente, y todas las casillas cuadran',
    (numeros, operaciones) => {
      const forma = normalizar({ estrategia, inicial: numeros });
      let estado = construir(forma);
      let valores = forma.inicial;
      for (const una of operaciones) {
        if (motivoParaNoHacer(estado, una) !== null) continue;
        const plan = planear(estado, una);
        estado = aplicarPlan(estado, plan);
        valores = despuesDe(valores, una);
        expect(plan.resultado).toEqual(
          una.tipo === 'anadir'
            ? { tipo: 'anadido' }
            : { tipo: 'suma', valor: sumar(valores.slice(una.desde - 1, una.hasta)) },
        );
        expect(conLoQueSeDebe(estado)).toEqual(sumasDe(forma, valores));
      }
    },
  );
});
