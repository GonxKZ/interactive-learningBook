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
    return {
      piezas: ids.map((nombre, indice) => ({
        id: nombre,
        padre: indice === 0 || padres[indice] === null ? null : `p${(padres[indice] ?? 0) % indice}`,
        nombre,
        categoria: 'ilustracion',
        queEs: 'x',
        porQue: 'y',
      })),
      relaciones,
      recorridos: [],
    };
  });

const conQuitadas = anatomias.chain((anatomia) =>
  fc.tuple(fc.constant(anatomia), fc.subarray(anatomia.piezas.map(({ id }) => id))),
);

describe('leyes de quitar', () => {
  test.prop([anatomias])('quitar una sola pieza tumba lo mismo que dice el índice', (anatomia) => {
    const indice = indexarAnatomia(anatomia);
    for (const { id } of anatomia.piezas) {
      expect(new Set(caidasSin(indice, [id]).keys())).toEqual(indice.sin(id));
    }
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
