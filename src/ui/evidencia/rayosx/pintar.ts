/**
 * El HTML de lo que se copia de una capa a otra parte de la figura. El corte impreso, el que se pinta al elegir otro
 * trozo y las hojas de cada capa están hechos de los mismos renglones.
 */
import { trozosHtml } from '../codigo/html.ts';
import type { Simbolo, TrozoConSimbolo } from './simbolos.ts';

/** Los símbolos que contienen a uno, él incluido: con cualquiera de ellos se enciende. */
export function losQueLoContienen(simbolos: readonly Simbolo[], lugar: number): readonly number[] {
  const suyo = simbolos[lugar];
  if (suyo === undefined) return [];
  return simbolos.flatMap(({ linea, desde, hasta }, otro) =>
    linea === suyo.linea && desde <= suyo.desde && hasta >= suyo.hasta ? [otro] : [],
  );
}

/** Una línea del código con sus símbolos. El primer trozo de cada uno es el que recibe el foco. */
export function codigoHtml(
  trozos: readonly TrozoConSimbolo[],
  simbolos: readonly Simbolo[],
  inicial: number,
): string {
  const vistos = new Set<number>();
  const grupos: { readonly simbolo: number | null; readonly trozos: TrozoConSimbolo[] }[] = [];
  for (const trozo of trozos) {
    const ultimo = grupos.at(-1);
    if (ultimo?.simbolo === trozo.simbolo) ultimo.trozos.push(trozo);
    else grupos.push({ simbolo: trozo.simbolo, trozos: [trozo] });
  }
  return grupos
    .map(({ simbolo, trozos: suyos }) => {
      const html = trozosHtml(suyos);
      if (simbolo === null) return html;
      const enciende = losQueLoContienen(simbolos, simbolo);
      const atributos = [
        'class="rx-simbolo"',
        `data-propio="${simbolo}"`,
        `data-enciende="${enciende.join(' ')}"`,
        ...(vistos.has(simbolo) ? [] : ['data-primero']),
        ...(enciende.includes(inicial) ? ['data-encendido'] : []),
      ];
      vistos.add(simbolo);
      return `<span ${atributos.join(' ')}>${html}</span>`;
    })
    .join('');
}

/** Cómo se dice un símbolo: el código, en un solo renglón. */
export const decirSimbolo = ({ texto }: Pick<Simbolo, 'texto'>): string => texto.replace(/\s+/gu, ' ');
