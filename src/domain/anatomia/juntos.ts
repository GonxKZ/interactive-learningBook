/**
 * Los vínculos de una pieza que tienen la misma explicación, juntos: siete expresiones que llevan la dirección del mismo
 * objeto se cuentan en una frase, y no en siete.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { IndiceDeAnatomia, Pieza, Vinculo } from './anatomia.ts';
import { LECTURAS } from './relacion.ts';
import type { Matiz } from './relacion.ts';

export interface Lectura {
  /** Lo que se lee desde la pieza: «entrega datos a», o al revés, «recibe datos de». */
  readonly verbo: string;
  readonly otras: readonly IdPieza[];
}

export interface Juntos {
  /** Uno cualquiera de ellos: de aquí salen la explicación, la cita y la lámina, que son las de todos. */
  readonly vinculo: Vinculo;
  readonly lecturas: readonly Lectura[];
}

/** Cómo se lee un vínculo desde la pieza. Si tiene un matiz, con el verbo del matiz. */
export function verboDe({ relacion, sentido }: Vinculo, matices: readonly Matiz[] = []): string {
  const lectura = matices.find(({ id }) => id === relacion.matiz) ?? LECTURAS[relacion.tipo];
  return sentido === 'sale' ? lectura.directa : lectura.inversa;
}

/** En el orden en el que aparece el primero de cada grupo, y dentro de él, el primero de cada verbo. */
export function juntarVinculos(
  vinculos: readonly Vinculo[],
  matices: readonly Matiz[] = [],
): readonly Juntos[] {
  const grupos = new Map<string, { readonly vinculo: Vinculo; readonly porVerbo: Map<string, IdPieza[]> }>();
  for (const vinculo of vinculos) {
    const { relacion, lamina, otra } = vinculo;
    const { recurso, lugar } = relacion.cita ?? {};
    const razon = JSON.stringify([relacion.explicacion, lamina, recurso, lugar]);
    const grupo = grupos.get(razon) ?? { vinculo, porVerbo: new Map<string, IdPieza[]>() };
    grupos.set(razon, grupo);
    const verbo = verboDe(vinculo, matices);
    grupo.porVerbo.set(verbo, [...(grupo.porVerbo.get(verbo) ?? []), otra]);
  }
  return [...grupos.values()].map(({ vinculo, porVerbo }) => ({
    vinculo,
    lecturas: [...porVerbo].map(([verbo, otras]) => ({ verbo, otras })),
  }));
}

/**
 * El nombre de una pieza entre otras. Si alguna se llama igual, se dice además dentro de cuál está: «Estado (Núcleo 1)».
 * Se mira a la misma altura en todas las que se llaman así, la primera a la que ya no coincide ninguna.
 */
export function nombreEntre(
  pieza: Pieza,
  otras: readonly IdPieza[],
  indice: Pick<IndiceDeAnatomia, 'ancestros' | 'pieza'>,
): string {
  const tocayas = [...new Set([pieza.id, ...otras])].filter(
    (otra) => indice.pieza(otra)?.nombre === pieza.nombre,
  );
  if (tocayas.length < 2) return pieza.nombre;
  const madre = indice.ancestros(pieza.id).find((_, altura) => {
    const suyas = tocayas.map((otra) => indice.ancestros(otra)[altura]?.nombre);
    return new Set(suyas).size === suyas.length;
  });
  return madre === undefined ? pieza.nombre : `${pieza.nombre} (${madre.nombre})`;
}
