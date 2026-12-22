/**
 * El dibujo y su anatomía cuentan lo mismo.
 *
 * Al construir se compara lo que dice la anatomía con lo que de verdad está dibujado: cada pieza
 * declarada aparece en el dibujo, nada aparece sin declarar y cada pieza está dibujada dentro de la que
 * la contiene. Un dibujo que se aparta de su anatomía enseñaría una cosa y explicaría otra.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Pieza } from './anatomia.ts';

type Declarada = Pick<Pieza, 'id' | 'padre'>;

/** Un elemento del dibujo marcado como pieza, y la pieza dibujada más cercana que lo envuelve. */
export interface PiezaDibujada {
  readonly id: IdPieza;
  readonly dentroDe: IdPieza | null;
}

export interface OpcionesDeCotejo {
  /** En una disección una pieza puede ocupar varios tramos del texto, como los dos paréntesis de un par. */
  readonly repetidas?: 'se-permiten' | 'no';
}

/** Vacío si el dibujo y la anatomía coinciden. */
export function defectosDeDibujo(
  declaradas: readonly Declarada[],
  dibujadas: readonly PiezaDibujada[],
  { repetidas = 'no' }: OpcionesDeCotejo = {},
): readonly string[] {
  const padres = new Map(declaradas.map(({ id, padre }) => [id, padre]));
  const veces = new Map<IdPieza, number>();
  for (const { id } of dibujadas) veces.set(id, (veces.get(id) ?? 0) + 1);
  const defectos = declaradas
    .filter(({ id }) => !veces.has(id))
    .map(({ id }) => `«${id}» está declarada pero no dibujada`);
  const vistas = new Set<IdPieza>();
  for (const { id, dentroDe } of dibujadas) {
    if (vistas.has(id)) continue;
    vistas.add(id);
    const padre = padres.get(id);
    if (padre === undefined) {
      defectos.push(`«${id}» está dibujada pero no declarada`);
      continue;
    }
    if (padre !== dentroDe) {
      const donde = dentroDe === null ? 'está dibujada suelta' : `está dibujada dentro de «${dentroDe}»`;
      const deQue = padre === null ? 'no forma parte de nada' : `forma parte de «${padre}»`;
      defectos.push(`«${id}» ${donde}, pero ${deQue}`);
    }
    const cuantas = veces.get(id) ?? 0;
    if (cuantas > 1 && repetidas === 'no') defectos.push(`«${id}» está dibujada ${cuantas} veces`);
  }
  return defectos;
}

/**
 * Número de cada pieza en la leyenda y en las llamadas del dibujo: seguidos, en el orden en que se
 * declaran, y cada contenedor antes que sus partes. Lo que cuelga de una pieza inexistente va al final.
 */
export function numerarPiezas(piezas: readonly Declarada[]): ReadonlyMap<IdPieza, number> {
  const ids = new Set(piezas.map(({ id }) => id));
  const hijas = new Map<IdPieza, Declarada[]>();
  for (const pieza of piezas) {
    if (pieza.padre === null) continue;
    hijas.set(pieza.padre, [...(hijas.get(pieza.padre) ?? []), pieza]);
  }
  const numeros = new Map<IdPieza, number>();
  const visitar = (pieza: Declarada): void => {
    if (numeros.has(pieza.id)) return;
    numeros.set(pieza.id, numeros.size + 1);
    for (const hija of hijas.get(pieza.id) ?? []) visitar(hija);
  };
  for (const pieza of piezas) if (pieza.padre === null) visitar(pieza);
  for (const pieza of piezas) if (pieza.padre !== null && !ids.has(pieza.padre)) visitar(pieza);
  for (const pieza of piezas) visitar(pieza);
  return numeros;
}
