import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { dibujar, grafos, ordenes } from './_pruebas/grafos.ts';
import { chocan, compilarPases, picoDe, vivasEn } from './compilar.ts';
import type { Estancia, Plan, Reparto } from './compilar.ts';
import type { Pase } from './grafo.ts';
import { ejecutar } from './tarjeta.ts';
import type { Tarjeta } from './tarjeta.ts';

const repartos = fc.constantFrom<Reparto>('sin-compartir', 'segun-llegan', 'grandes-primero');

/** El menor pico que se puede conseguir: colocando abajo del todo, en todos los órdenes posibles. */
function mejorPico(estancias: readonly Estancia[]): number {
  const picos = ordenes(estancias).map((orden) => {
    const puestas: Estancia[] = [];
    for (const una of orden) {
      let pagina = 0;
      for (;;) {
        const donde = { ...una, pagina };
        const estorba = puestas.filter((otra) => chocan(donde, otra));
        if (estorba.length === 0) {
          puestas.push(donde);
          break;
        }
        pagina = Math.min(...estorba.map((otra) => otra.pagina + otra.paginas));
      }
    }
    return picoDe(puestas);
  });
  return Math.min(...picos);
}

function pasarEntero(plan: Plan, barreras = plan.barreras) {
  let tarjeta: Tarjeta = { empezo: 0, ejecutados: [], memoria: [] };
  const averias = plan.pases.flatMap((pase) => {
    const paso = ejecutar(plan, barreras, tarjeta, pase);
    tarjeta = paso.tarjeta;
    return paso.averias;
  });
  return { ...tarjeta, averias };
}

describe('los pases que se quitan', () => {
  test.prop([grafos])('no cambian lo que se ve ni lo que se guarda', (declarados) => {
    expect(dibujar(compilarPases(declarados, 'sin-compartir').pases)).toBe(dibujar(declarados));
  });

  test.prop([grafos])('son todos los que se podían quitar', (declarados) => {
    const { pases } = compilarPases(declarados, 'sin-compartir');
    for (const { id } of pases) {
      if (id === 'presentar') continue;
      expect(dibujar(pases.filter((uno) => uno.id !== id))).not.toBe(dibujar(declarados));
    }
  });
});

describe('la memoria', () => {
  test.prop([grafos, repartos])(
    'nadie pisa a nadie, y cabe entre el mínimo y la suma',
    (declarados, reparto) => {
      const { estancias, pases, pico, minimo, sueltas } = compilarPases(declarados, reparto, true);
      estancias.forEach((una, cual) => {
        expect(estancias.slice(cual + 1).filter((otra) => chocan(una, otra))).toEqual([]);
      });
      pases.forEach((_, turno) => expect(vivasEn(estancias, turno)).toBeLessThanOrEqual(minimo));
      expect(minimo).toBeLessThanOrEqual(pico);
      expect(pico).toBeLessThanOrEqual(sueltas);
    },
  );

  test.prop([grafos, repartos], { numRuns: 60 })(
    'ningún reparto baja del mejor posible, y el mejor posible no baja del mínimo',
    (declarados, reparto) => {
      const { estancias, pico, minimo } = compilarPases(declarados, reparto);
      fc.pre(estancias.length <= 6);
      const mejor = mejorPico(estancias);
      expect(mejor).toBeLessThanOrEqual(pico);
      expect(minimo).toBeLessThanOrEqual(mejor);
    },
  );
});

/** Si dos pases no pueden coincidir en el tiempo: uno escribe donde el otro lee o escribe. */
function seEstorban({ estancias }: Plan, uno: Pase, otro: Pase): boolean {
  const paginas = (recurso: Pase['lee'][number]) => {
    const suya = estancias.find((una) => una.recurso === recurso);
    return suya === undefined ? null : [suya.pagina, suya.pagina + suya.paginas];
  };
  const mismoSitio = (a: Pase['lee'][number], b: Pase['lee'][number]): boolean => {
    if (a === b) return true;
    const [deA, deB] = [paginas(a), paginas(b)];
    if (deA === null || deB === null) return false;
    return (deA[0] ?? 0) < (deB[1] ?? 0) && (deB[0] ?? 0) < (deA[1] ?? 0);
  };
  const choca = (escribe: Pase['escribe'], toca: Pase['lee']): boolean =>
    escribe.some((a) => toca.some((b) => mismoSitio(a, b)));
  return choca(uno.escribe, [...otro.lee, ...otro.escribe]) || choca(otro.escribe, uno.lee);
}

describe('las barreras', () => {
  test.prop([grafos, repartos])('con todas puestas, no se estropea nada', (declarados, reparto) => {
    const plan = compilarPases(declarados, reparto);
    expect(pasarEntero(plan).averias).toEqual([]);
  });

  test.prop([grafos, repartos])(
    'dos pases que se estorban nunca coinciden en el tiempo',
    (declarados, reparto) => {
      const plan = compilarPases(declarados, reparto);
      const { ejecutados } = pasarEntero(plan);
      ejecutados.forEach((uno, cual) => {
        for (const otro of ejecutados.slice(cual + 1)) {
          if (otro.inicio >= uno.fin) continue;
          const [a, b] = [uno, otro].map(({ pase }) => plan.pases.find(({ id }) => id === pase));
          if (a !== undefined && b !== undefined) expect(seEstorban(plan, a, b)).toBe(false);
        }
      });
    },
  );

  test.prop([grafos, repartos, fc.nat()])(
    'quitar una nunca retrasa el fotograma',
    (declarados, reparto, cual) => {
      const plan = compilarPases(declarados, reparto);
      fc.pre(plan.barreras.length > 0);
      const acaba = (barreras: Plan['barreras']): number =>
        Math.max(0, ...pasarEntero(plan, barreras).ejecutados.map(({ fin }) => fin));
      expect(acaba(plan.barreras.toSpliced(cual % plan.barreras.length, 1))).toBeLessThanOrEqual(
        acaba(plan.barreras),
      );
    },
  );
});
