/** Lámina: una anatomía dibujada, con su escala, sus fuentes y sus límites declarados. */
import type { Cita, IdLamina, IdPieza } from '../compartido/identificadores.ts';
import type { Anatomia, Vinculo } from './anatomia.ts';
import type { MatizDeLamina } from './relacion.ts';

export interface Lamina extends Anatomia {
  readonly id: IdLamina;
  readonly titulo: string;
  readonly matices?: readonly MatizDeLamina[];
  /** La pregunta que la lámina responde. */
  readonly pregunta: string;
  /** Tamaño real, en metros, de lo que abarca el dibujo. Se omite si lo dibujado no ocupa un lugar. */
  readonly metros?: number;
  /** Qué simplifica u omite el dibujo, y por qué importa saberlo. */
  readonly omite: readonly [string, ...string[]];
  readonly fuentes: readonly [Cita, ...Cita[]];
}

/** Láminas a las que se llega acercándose a una pieza de esta. */
export function laminasQueAbre(lamina: Lamina): readonly IdLamina[] {
  return [...new Set(lamina.piezas.flatMap((pieza) => pieza.abre ?? []))];
}

/**
 * Defectos del conjunto: uniones rotas entre láminas y descensos imposibles.
 *
 * A una misma lámina se puede llegar desde varias —una línea de caché aparece en muchos sitios—; lo que
 * no puede ocurrir es que acercándose una y otra vez se acabe donde se empezó.
 */
export function defectosDeLaminas(laminas: readonly Lamina[]): readonly string[] {
  const porId = new Map(laminas.map((lamina) => [lamina.id, lamina]));
  const abiertasDesde = new Map(laminas.map((lamina) => [lamina.id, laminasQueAbre(lamina)]));
  const defectos: string[] = [];

  for (const lamina of laminas) {
    for (const { hacia, enLamina } of lamina.relaciones) {
      if (enLamina === undefined) continue;
      const destino = porId.get(enLamina);
      if (enLamina === lamina.id)
        defectos.push(`${lamina.id} dice que «${hacia}» está en otra lámina: ella misma`);
      else if (destino === undefined) defectos.push(`${lamina.id} remite a ${enLamina}, que no existe`);
      else if (!destino.piezas.some((pieza) => pieza.id === hacia)) {
        defectos.push(`${lamina.id} remite a «${hacia}», que no está en ${enLamina}`);
      }
    }
    for (const abierta of abiertasDesde.get(lamina.id) ?? []) {
      const hija = porId.get(abierta);
      if (hija === undefined) defectos.push(`${lamina.id} se abre en ${abierta}, que no existe`);
      else if ((hija.metros ?? 0) > (lamina.metros ?? Infinity)) {
        defectos.push(`${lamina.id} se abre en ${abierta}, que abarca más que ella`);
      }
    }
  }

  for (const { id } of laminas) {
    const alcanzadas = new Set(abiertasDesde.get(id));
    for (const alcanzada of alcanzadas) {
      for (const siguiente of abiertasDesde.get(alcanzada) ?? []) alcanzadas.add(siguiente);
    }
    if (alcanzadas.has(id)) defectos.push(`Acercándose desde ${id} se vuelve a ${id}`);
  }
  return defectos;
}

/**
 * Vínculos que otras láminas declaran hacia piezas de esta.
 *
 * Una relación se lee desde sus dos extremos. Si la lámina de la L2 dice que alimenta a las líneas de la
 * L1, quien mira esas líneas en la lámina de la L1 tiene que verlo también, leído al revés y con el
 * camino a la otra lámina. Se ignoran las que apuntan a piezas que no existen o a la lámina de la que
 * salen: son defectos que `defectosDeLaminas` ya señala.
 */
export function vinculosQueLlegan(
  laminas: readonly Lamina[],
  destino: IdLamina,
): ReadonlyMap<IdPieza, readonly Vinculo[]> {
  const piezas = new Set(laminas.find(({ id }) => id === destino)?.piezas.map(({ id }) => id));
  const llegan = new Map<IdPieza, Vinculo[]>();
  for (const { id, relaciones } of laminas) {
    if (id === destino) continue;
    for (const relacion of relaciones) {
      if (relacion.enLamina !== destino || !piezas.has(relacion.hacia)) continue;
      const vinculo: Vinculo = { relacion, otra: relacion.desde, lamina: id, sentido: 'llega' };
      llegan.set(relacion.hacia, [...(llegan.get(relacion.hacia) ?? []), vinculo]);
    }
  }
  return llegan;
}
