/**
 * Los vínculos de una pieza que tienen la misma explicación, juntos: siete expresiones que llevan la dirección del mismo
 * objeto se cuentan en una frase, y no en siete.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { IndiceDeAnatomia, Pieza, Vinculo } from './anatomia.ts';
import type { DosLados, Matiz, TipoDeRelacion } from './relacion.ts';

/**
 * Qué es una pieza para la que se está leyendo, dicho detrás de su nombre, como en la entrada de un diccionario. De
 * ninguna de las dos se sabe si es una o son varias, ni si es él o ella, así que ninguna de estas palabras concuerda con
 * ellas: «esto» es siempre la pieza de la que se habla.
 */
export const DETRAS: Readonly<Record<TipoDeRelacion, DosLados>> = {
  alimenta: { directa: 'adonde van sus datos', inversa: 'de donde vienen sus datos' },
  controla: { directa: 'a sus órdenes', inversa: 'al mando de esto' },
  traduce: { directa: 'adonde va su traducción', inversa: 'de donde viene su traducción' },
  apunta: { directa: 'adonde se apunta desde aquí', inversa: 'desde donde se apunta aquí' },
  posee: { directa: 'a su cargo', inversa: 'con esto a su cargo' },
  describe: { directa: 'lo que aquí se describe', inversa: 'donde se describe esto' },
  protege: { directa: 'a salvo gracias a esto', inversa: 'su protección' },
  espera: { directa: 'el motivo de su espera', inversa: 'a la espera de esto' },
  invalida: { directa: 'sin validez después de esto', inversa: 'donde esto pierde su validez' },
  copia: { directa: 'de donde sale esta copia', inversa: 'donde está su copia' },
  transforma: { directa: 'lo que resulta de esto', inversa: 'de donde sale esto' },
  precede: { directa: 'después de esto', inversa: 'antes de esto' },
  necesita: { directa: 'lo que esto necesita', inversa: 'donde hace falta esto' },
  compite: { directa: 'en competencia con esto', inversa: 'en competencia con esto' },
  acuerda: { directa: 'de acuerdo con esto', inversa: 'de acuerdo con esto' },
  equivale: { directa: 'con el mismo papel', inversa: 'con el mismo papel' },
};

export interface Lectura {
  /** Lo que se lee detrás de las otras: «adonde van sus datos», o al revés, «de donde vienen sus datos». */
  readonly detras: string;
  readonly otras: readonly IdPieza[];
}

export interface Juntos {
  /** Uno cualquiera de ellos: de aquí salen la explicación, la cita y la lámina, que son las de todos. */
  readonly vinculo: Vinculo;
  readonly lecturas: readonly Lectura[];
}

/** Lo que es la otra pieza para la que se lee. Si el vínculo tiene un matiz que lo dice, con sus palabras. */
export function detrasDe({ relacion, sentido }: Vinculo, matices: readonly Matiz[] = []): string {
  const { directa, inversa } =
    matices.find(({ id }) => id === relacion.matiz)?.detras ?? DETRAS[relacion.tipo];
  return sentido === 'sale' ? directa : inversa;
}

/** En el orden en el que aparece el primero de cada grupo, y dentro de él, el primero de cada relación. */
export function juntarVinculos(
  vinculos: readonly Vinculo[],
  matices: readonly Matiz[] = [],
): readonly Juntos[] {
  const grupos = new Map<
    string,
    { readonly vinculo: Vinculo; readonly porLoQueSon: Map<string, IdPieza[]> }
  >();
  for (const vinculo of vinculos) {
    const { relacion, lamina, otra } = vinculo;
    const { recurso, lugar } = relacion.cita ?? {};
    const razon = JSON.stringify([relacion.explicacion, lamina, recurso, lugar]);
    const grupo = grupos.get(razon) ?? { vinculo, porLoQueSon: new Map<string, IdPieza[]>() };
    grupos.set(razon, grupo);
    const detras = detrasDe(vinculo, matices);
    grupo.porLoQueSon.set(detras, [...(grupo.porLoQueSon.get(detras) ?? []), otra]);
  }
  return [...grupos.values()].map(({ vinculo, porLoQueSon }) => ({
    vinculo,
    lecturas: [...porLoQueSon].map(([detras, otras]) => ({ detras, otras })),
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
