/**
 * Los momentos de una mesa, repartidos en páginas. Una mesa grande tiene más de mil, y todos en la misma página son un
 * millón de elementos: Chrome tarda minutos y se queda sin memoria.
 */

/**
 * Qué momentos van en cada página. Una historia no se parte: se mira si el dibujo cambia de alto de un paso a otro, y para
 * eso tienen que estar todos juntos. Si una sola pasa del `limite`, va en una página para ella.
 */
export function enTrozos(
  momentos: readonly { readonly historia: string }[],
  limite: number,
): readonly (readonly number[])[] {
  const trozos: number[][] = [];
  let historia: number[] = [];
  const cerrar = (): void => {
    const ultimo = trozos.at(-1);
    if (historia.length === 0) return;
    if (ultimo !== undefined && ultimo.length + historia.length <= limite) ultimo.push(...historia);
    else trozos.push(historia);
    historia = [];
  };
  momentos.forEach((momento, lugar) => {
    if (lugar > 0 && momentos[lugar - 1]?.historia !== momento.historia) cerrar();
    historia.push(lugar);
  });
  cerrar();
  return trozos;
}

/** Un momento ya puesto en la página: cuánto texto lleva, y dónde está cada una de sus cosas. */
export interface MomentoColocado {
  readonly texto: number;
  readonly sitios: readonly string[];
}

export interface Peso {
  readonly texto: number;
  readonly rareza: number;
}

/**
 * Lo que hace que un momento merezca mirarse con más cuidado: cuánto texto lleva y cuántas cosas están en él donde no están
 * en ningún otro. Un botón que solo encoge en el paso 7 se nota en lo segundo. Se cuenta entre los momentos de todas las
 * páginas, así que da lo mismo cómo se hayan repartido.
 */
export function pesar(paginas: readonly (readonly MomentoColocado[])[]): readonly Peso[] {
  const momentos = paginas.flat();
  const momentosCon = new Map<string, number>();
  for (const { sitios } of momentos)
    for (const sitio of sitios) momentosCon.set(sitio, (momentosCon.get(sitio) ?? 0) + 1);
  return momentos.map(({ texto, sitios }) => ({
    texto,
    rareza: sitios.reduce((suma, sitio) => suma + 1 / (momentosCon.get(sitio) ?? 1), 0),
  }));
}
