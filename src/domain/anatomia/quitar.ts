/**
 * «¿Y si no estuviera?» con varias piezas quitadas a la vez.
 *
 * `indice.sin` responde por una sola pieza. Para ver caer al líder de un grupo de réplicas hay que
 * quitar varias, y para explicarlo hay que saber por qué cae cada una: porque era parte de lo quitado,
 * porque lo necesitaba, o porque su grupo se quedó sin las piezas mínimas.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { IndiceDeAnatomia } from './anatomia.ts';
import type { Relacion } from './relacion.ts';

export type CausaDeCaida =
  | { readonly tipo: 'parte'; readonly de: IdPieza }
  | { readonly tipo: 'necesita'; readonly de: IdPieza; readonly relacion: Relacion }
  | {
      readonly tipo: 'quorum';
      readonly grupo: string;
      readonly minimo: number;
      /** Miembros del grupo, también los de otras láminas. */
      readonly miembros: number;
      /** Las del grupo que ya no están, en el orden en que se declararon. Nunca una de otra lámina. */
      readonly perdidos: readonly IdPieza[];
    };

/**
 * Lo que cae al quitar estas piezas, en el orden en que cae, con la causa de cada caída. Las quitadas
 * no se cuentan.
 */
export function caidasSin(
  indice: IndiceDeAnatomia,
  quitadas: Iterable<IdPieza>,
): ReadonlyMap<IdPieza, CausaDeCaida> {
  const abajo = new Set(quitadas);
  const caidas = new Map<IdPieza, CausaDeCaida>();
  const caer = (id: IdPieza, causa: CausaDeCaida): void => {
    if (abajo.has(id)) return;
    abajo.add(id);
    caidas.set(id, causa);
  };
  // El conjunto crece mientras se recorre: cada pieza caída se visita una sola vez.
  for (const actual of abajo) {
    for (const parte of indice.partes(actual)) caer(parte.id, { tipo: 'parte', de: actual });
    for (const { relacion, sentido, lamina } of indice.vinculos(actual)) {
      if (sentido !== 'llega' || relacion.tipo !== 'necesita' || lamina !== null) continue;
      const dependiente = relacion.desde;
      const { quorum } = relacion;
      if (quorum === undefined) {
        caer(dependiente, { tipo: 'necesita', de: actual, relacion });
        continue;
      }
      // Los miembros dibujados en otra lámina cuentan en el grupo, pero desde aquí no se pueden quitar:
      // siguen siempre en pie, aunque aquí haya una pieza que se llame igual.
      const grupo = indice
        .vinculos(dependiente)
        .filter(
          (vinculo) =>
            vinculo.sentido === 'sale' &&
            vinculo.relacion.tipo === 'necesita' &&
            vinculo.relacion.quorum?.grupo === quorum.grupo,
        );
      const perdidos = grupo
        .filter((vinculo) => vinculo.lamina === null && abajo.has(vinculo.otra))
        .map((vinculo) => vinculo.otra);
      if (grupo.length - perdidos.length < quorum.minimo) {
        caer(dependiente, {
          tipo: 'quorum',
          grupo: quorum.grupo,
          minimo: quorum.minimo,
          miembros: grupo.length,
          perdidos,
        });
      }
    }
  }
  return caidas;
}
