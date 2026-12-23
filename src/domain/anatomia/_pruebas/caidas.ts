import { fc } from '@fast-check/vitest';
import type { Anatomia } from '../anatomia.ts';
import type { Relacion } from '../relacion.ts';

/** Anatomías con jerarquía, dependencias y grupos con quórum. */
export const anatomias = fc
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

export const conQuitadas = anatomias.chain((anatomia) =>
  fc.tuple(fc.constant(anatomia), fc.subarray(anatomia.piezas.map(({ id }) => id))),
);

/**
 * La regla escrita sin ningún atajo: una pieza cae si cae la que la contiene, si cae algo que necesita
 * sin grupo, o si en uno de sus grupos quedan en pie menos de las que exige. Los miembros de otra lámina
 * siempre siguen en pie.
 */
export function sinSosten(anatomia: Anatomia, id: string, fuera: ReadonlySet<string>): boolean {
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
