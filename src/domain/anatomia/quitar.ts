/**
 * «¿Y si no estuviera?» con varias piezas quitadas a la vez.
 *
 * Para ver caer al líder de un grupo de réplicas hay que quitar varias, y para explicarlo hay que saber
 * por qué cae cada una: porque era parte de lo quitado, porque lo necesitaba, o porque su grupo se quedó
 * sin las piezas mínimas.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { IndiceDeAnatomia, Vinculo } from './anatomia.ts';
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

/** Las piezas de las que una depende juntas, y cuántas de esta lámina se han perdido ya. */
interface Grupo {
  /** También las de otras láminas, que desde aquí no se pueden quitar y siguen siempre en pie. */
  readonly miembros: readonly Vinculo[];
  perdidas: number;
}

/**
 * Lo que cae al quitar estas piezas, en el orden en que cae, con la causa de cada caída. Las partes caen
 * a la vez que lo que las contiene. Las quitadas no se cuentan. Es la respuesta a «¿y si no estuviera?»: varias a la vez no es lo mismo que una tras
 * otra, porque un grupo de cinco réplicas aguanta cualquier caída suelta, pero no tres juntas.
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
    caerPartesDe(id);
  };
  const caerPartesDe = (id: IdPieza): void => {
    for (const parte of indice.partes(id)) caer(parte.id, { tipo: 'parte', de: id });
  };
  for (const id of [...abajo]) caerPartesDe(id);
  // Cada grupo se reúne una sola vez y luego solo se cuentan sus bajas: así un grupo de miles de
  // réplicas cae tan deprisa como una cadena de miles de piezas.
  const grupos = new Map<string, Grupo>();
  const grupoDe = (dependiente: IdPieza, nombre: string): Grupo => {
    const clave = JSON.stringify([dependiente, nombre]);
    const hecho = grupos.get(clave);
    if (hecho !== undefined) return hecho;
    const miembros = indice
      .vinculos(dependiente)
      .filter(
        ({ sentido, relacion }) =>
          sentido === 'sale' && relacion.tipo === 'necesita' && relacion.quorum?.grupo === nombre,
      );
    const nuevo = { miembros, perdidas: 0 };
    grupos.set(clave, nuevo);
    return nuevo;
  };
  // El conjunto crece mientras se recorre: cada pieza caída se visita una sola vez. Lo que llega a una
  // pieza siempre viene de esta lámina.
  for (const actual of abajo) {
    for (const { relacion, sentido } of indice.vinculos(actual)) {
      if (sentido !== 'llega' || relacion.tipo !== 'necesita' || abajo.has(relacion.desde)) continue;
      const { desde: dependiente, quorum } = relacion;
      if (quorum === undefined) {
        caer(dependiente, { tipo: 'necesita', de: actual, relacion });
        continue;
      }
      const grupo = grupoDe(dependiente, quorum.grupo);
      grupo.perdidas += 1;
      if (grupo.miembros.length - grupo.perdidas >= quorum.minimo) continue;
      caer(dependiente, {
        tipo: 'quorum',
        grupo: quorum.grupo,
        minimo: quorum.minimo,
        miembros: grupo.miembros.length,
        perdidos: grupo.miembros
          .filter((vinculo) => vinculo.lamina === null && abajo.has(vinculo.otra))
          .map((vinculo) => vinculo.otra),
      });
    }
  }
  return caidas;
}
