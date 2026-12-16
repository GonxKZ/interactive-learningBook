import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia } from './anatomia.ts';
import { caidasSin } from './quitar.ts';
import type { Relacion } from './relacion.ts';

/** Anatomías con jerarquía, dependencias y grupos con quórum. */
const anatomias = fc
  .array(fc.option(fc.nat()), { minLength: 2, maxLength: 12 })
  .chain((padres) => {
    const ids = padres.map((_, indice) => `p${indice}`);
    const id = fc.constantFrom(...ids);
    const relacion = fc.record({
      desde: id,
      hacia: id,
      grupo: fc.option(fc.constantFrom('a', 'b'), { nil: undefined }),
      otroVerbo: fc.boolean(),
    });
    return fc.tuple(
      fc.constant({ ids, padres }),
      fc.array(relacion, { maxLength: 24 }),
      fc.integer({ min: 1, max: 3 }),
    );
  })
  .map(([{ ids, padres }, crudas, minimo]): Anatomia => {
    const vistas = new Set<string>();
    const relaciones = crudas.flatMap(({ desde, hacia, grupo, otroVerbo }): Relacion[] => {
      const clave = `${desde}>${hacia}`;
      if (desde === hacia || vistas.has(clave)) return [];
      vistas.add(clave);
      if (otroVerbo) return [{ tipo: 'alimenta', desde, hacia, explicacion: 'x' }];
      return [
        {
          tipo: 'necesita',
          desde,
          hacia,
          explicacion: 'x',
          ...(grupo === undefined ? {} : { quorum: { grupo, minimo } }),
        },
      ];
    });
    // Como en una anatomía válida, ningún grupo exige más piezas de las que tiene.
    const tamanos = new Map<string, number>();
    const claveDe = (r: Relacion): string => JSON.stringify([r.desde, r.quorum?.grupo]);
    for (const r of relaciones)
      if (r.quorum !== undefined) tamanos.set(claveDe(r), (tamanos.get(claveDe(r)) ?? 0) + 1);
    return {
      piezas: ids.map((nombre, indice) => ({
        id: nombre,
        padre: indice === 0 || padres[indice] === null ? null : `p${(padres[indice] ?? 0) % indice}`,
        nombre,
        categoria: 'ilustracion',
        queEs: 'x',
        porQue: 'y',
      })),
      relaciones: relaciones.map((r) =>
        r.quorum === undefined
          ? r
          : {
              ...r,
              quorum: { ...r.quorum, minimo: Math.min(r.quorum.minimo, tamanos.get(claveDe(r)) ?? 1) },
            },
      ),
      recorridos: [],
    };
  });

const conQuitadas = anatomias.chain((anatomia) =>
  fc.tuple(fc.constant(anatomia), fc.subarray(anatomia.piezas.map(({ id }) => id))),
);

/**
 * La regla escrita sin ningún atajo: una pieza cae si cae la que la contiene, si cae algo que necesita
 * sin grupo, o si en uno de sus grupos quedan en pie menos de las que exige. Los miembros de otra lámina
 * siempre siguen en pie.
 */
function sinSosten(anatomia: Anatomia, id: string, fuera: ReadonlySet<string>): boolean {
  const pieza = anatomia.piezas.find((una) => una.id === id);
  if (pieza !== undefined && pieza.padre !== null && fuera.has(pieza.padre)) return true;
  const necesita = anatomia.relaciones.filter((r) => r.tipo === 'necesita' && r.desde === id);
  if (necesita.some((r) => r.quorum === undefined && r.enLamina === undefined && fuera.has(r.hacia)))
    return true;
  const grupos = Map.groupBy(
    necesita.filter((r) => r.quorum !== undefined),
    (r) => r.quorum?.grupo ?? '',
  );
  return [...grupos.values()].some((miembros) => {
    const enPie = miembros.filter((r) => r.enLamina !== undefined || !fuera.has(r.hacia)).length;
    return enPie < (miembros[0]?.quorum?.minimo ?? 1);
  });
}

function caenAMano(anatomia: Anatomia, quitadas: readonly string[]): ReadonlySet<string> {
  const fuera = new Set(quitadas);
  for (let cambia = true; cambia;) {
    cambia = false;
    for (const { id } of anatomia.piezas) {
      if (!fuera.has(id) && sinSosten(anatomia, id, fuera)) {
        fuera.add(id);
        cambia = true;
      }
    }
  }
  for (const id of quitadas) fuera.delete(id);
  return fuera;
}

describe('leyes de quitar', () => {
  test.prop([conQuitadas])(
    'cae justo lo que cae repitiendo la regla hasta que nada cambia',
    ([anatomia, quitadas]) => {
      expect(new Set(caidasSin(indexarAnatomia(anatomia), quitadas).keys())).toEqual(
        caenAMano(anatomia, quitadas),
      );
    },
  );

  test.prop([conQuitadas])(
    'lo que queda en pie se sostiene, y lo que cae tiene un motivo',
    ([anatomia, quitadas]) => {
      const fuera = new Set([...quitadas, ...caidasSin(indexarAnatomia(anatomia), quitadas).keys()]);
      for (const pieza of anatomia.piezas) {
        if (quitadas.includes(pieza.id)) continue;
        expect(fuera.has(pieza.id)).toBe(sinSosten(anatomia, pieza.id, fuera));
      }
    },
  );

  test.prop([conQuitadas])(
    'quitar una pieza arrastra sus partes y nunca la cuenta a ella',
    ([anatomia, quitadas]) => {
      const indice = indexarAnatomia(anatomia);
      const caidas = caidasSin(indice, quitadas);
      for (const { id } of anatomia.piezas) {
        if (quitadas.includes(id)) continue;
        const deUnaQuitada = indice.ancestros(id).some((ancestro) => quitadas.includes(ancestro.id));
        if (deUnaQuitada) expect(caidas.has(id)).toBe(true);
      }
    },
  );

  test.prop([anatomias])(
    'exigir el grupo entero equivale a necesitar cada pieza por separado',
    (anatomia) => {
      const necesidades = anatomia.relaciones.filter((relacion) => relacion.tipo === 'necesita');
      const porOrigen = Map.groupBy(necesidades, ({ desde }) => desde);
      const sueltas: Anatomia = {
        ...anatomia,
        relaciones: anatomia.relaciones.map(({ quorum: _, ...relacion }) => relacion),
      };
      const juntas: Anatomia = {
        ...anatomia,
        relaciones: sueltas.relaciones.map((relacion) =>
          relacion.tipo === 'necesita'
            ? { ...relacion, quorum: { grupo: 'g', minimo: porOrigen.get(relacion.desde)?.length ?? 1 } }
            : relacion,
        ),
      };
      const [suelta, junta] = [indexarAnatomia(sueltas), indexarAnatomia(juntas)];
      for (const { id } of anatomia.piezas) {
        expect(new Set(caidasSin(junta, [id]).keys())).toEqual(new Set(caidasSin(suelta, [id]).keys()));
      }
    },
  );

  test.prop([anatomias])('cuanto menos se exige a un grupo, menos cae', (anatomia) => {
    const conMinimo = (minimo: number) =>
      indexarAnatomia({
        ...anatomia,
        relaciones: anatomia.relaciones.map((relacion) =>
          relacion.tipo === 'necesita' ? { ...relacion, quorum: { grupo: 'g', minimo } } : relacion,
        ),
      });
    const [laxa, exigente] = [conMinimo(1), conMinimo(2)];
    for (const { id } of anatomia.piezas) {
      const masExigente = caidasSin(exigente, [id]);
      for (const caida of caidasSin(laxa, [id]).keys()) expect(masExigente.has(caida)).toBe(true);
    }
  });

  test.prop([conQuitadas])('quitar varias tumba al menos lo que tumba cada una', ([anatomia, quitadas]) => {
    const indice = indexarAnatomia(anatomia);
    const juntas = new Set([...quitadas, ...caidasSin(indice, quitadas).keys()]);
    for (const una of quitadas)
      for (const caida of caidasSin(indice, [una]).keys()) expect(juntas.has(caida)).toBe(true);
  });

  test.prop([conQuitadas])('nada quitado aparece entre lo que cae', ([anatomia, quitadas]) => {
    const caidas = caidasSin(indexarAnatomia(anatomia), quitadas);
    for (const id of quitadas) expect(caidas.has(id)).toBe(false);
  });

  test.prop([conQuitadas])('quitar más nunca levanta nada', ([anatomia, quitadas]) => {
    const indice = indexarAnatomia(anatomia);
    const menos = caidasSin(indice, quitadas.slice(1));
    const mas = new Set([...caidasSin(indice, quitadas).keys(), ...quitadas]);
    for (const id of menos.keys()) expect(mas.has(id)).toBe(true);
  });

  test.prop([conQuitadas])('el orden en que se quitan no importa', ([anatomia, quitadas]) => {
    const indice = indexarAnatomia(anatomia);
    const alReves = [...quitadas].reverse();
    expect(new Set(caidasSin(indice, alReves).keys())).toEqual(new Set(caidasSin(indice, quitadas).keys()));
  });

  test.prop([conQuitadas])('cada causa apunta a algo quitado o caído antes', ([anatomia, quitadas]) => {
    const caidas = caidasSin(indexarAnatomia(anatomia), quitadas);
    const antes = new Set(quitadas);
    for (const [id, causa] of caidas) {
      const origenes = causa.tipo === 'quorum' ? causa.perdidos : [causa.de];
      for (const origen of origenes) expect(antes.has(origen)).toBe(true);
      antes.add(id);
    }
  });
});

/** La misma anatomía con miembros de otra lámina añadidos a cada grupo con quórum, a veces homónimos de los de aquí. */
const conMiembrosRemotos = conQuitadas.chain(([anatomia, quitadas]) =>
  fc
    .tuple(fc.constant(anatomia), fc.constant(quitadas), fc.integer({ min: 1, max: 3 }), fc.boolean())
    .map(([base, fuera, cuantos, homonimos]) => {
      const grupos = new Map<string, Relacion>();
      for (const relacion of base.relaciones) {
        if (relacion.quorum !== undefined) grupos.set(`${relacion.desde}/${relacion.quorum.grupo}`, relacion);
      }
      const remotas = [...grupos.values()].flatMap((modelo) =>
        Array.from({ length: cuantos }, (_, k): Relacion => ({
          ...modelo,
          hacia: homonimos ? `p${k}` : `remota-${k}`,
          enLamina: 'lam-otra',
        })),
      );
      return [base, { ...base, relaciones: [...base.relaciones, ...remotas] }, fuera] as const;
    }),
);

describe('leyes de quitar con grupos repartidos entre láminas', () => {
  test.prop([conMiembrosRemotos])(
    'con miembros en otra lámina, cae justo lo que cae repitiendo la regla',
    ([, repartida, quitadas]) => {
      expect(new Set(caidasSin(indexarAnatomia(repartida), quitadas).keys())).toEqual(
        caenAMano(repartida, quitadas),
      );
    },
  );

  test.prop([conMiembrosRemotos])(
    'sumar miembros de otra lámina a un grupo nunca hace caer más piezas',
    ([base, repartida, quitadas]) => {
      const antes = caidasSin(indexarAnatomia(base), quitadas);
      for (const id of caidasSin(indexarAnatomia(repartida), quitadas).keys())
        expect(antes.has(id)).toBe(true);
    },
  );

  test.prop([conMiembrosRemotos])(
    'los perdidos de un grupo son siempre miembros de esta lámina',
    ([, repartida, quitadas]) => {
      for (const causa of caidasSin(indexarAnatomia(repartida), quitadas).values()) {
        if (causa.tipo !== 'quorum') continue;
        const locales = repartida.relaciones
          .filter((r) => r.enLamina === undefined && r.quorum?.grupo === causa.grupo)
          .map((r) => r.hacia);
        for (const perdido of causa.perdidos) expect(locales).toContain(perdido);
        expect(causa.miembros).toBeGreaterThan(causa.perdidos.length);
      }
    },
  );
});
