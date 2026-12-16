/** Lámina: una anatomía dibujada, con su escala, sus fuentes y sus límites declarados. */
import type { Cita, IdLamina } from '../compartido/identificadores.ts';
import type { Anatomia } from './anatomia.ts';

export interface Lamina extends Anatomia {
  readonly id: IdLamina;
  readonly titulo: string;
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
