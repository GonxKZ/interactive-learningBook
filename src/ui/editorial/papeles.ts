/**
 * El HTML de una tabla que se toca: lee lo que ha escrito Markdown para casarlo con su explicación y pone un
 * botón en cada celda que tiene un papel detrás. Con `popovertarget`, el papel se abre también sin
 * JavaScript.
 */
import { claveDeCelda, comoSeLee } from '#dominio/explicaciones/tabla.ts';
import type { FilaExplicada, TablaExplicada, TablaImpresa } from '#dominio/explicaciones/tabla.ts';

const ENTIDADES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** El texto que se lee en un trozo de HTML. */
export const textoDe = (html: string): string =>
  html
    .replace(/<[^>]*>/gu, '')
    .replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/giu, (entera, decimal, hexadecimal, nombre) => {
      if (typeof decimal === 'string') return String.fromCodePoint(Number(decimal));
      if (typeof hexadecimal === 'string') return String.fromCodePoint(Number.parseInt(hexadecimal, 16));
      return ENTIDADES[String(nombre).toLowerCase()] ?? String(entera);
    })
    .replace(/\s+/gu, ' ')
    .trim();

const CELDA = /<(t[hd])\b([^>]*)>([\s\S]*?)<\/\1>/giu;
const FILA = /<tr\b([^>]*)>([\s\S]*?)<\/tr>/giu;
const CABEZA = /<thead\b[^>]*>[\s\S]*?<\/thead>/iu;
const CUERPO = /<tbody\b[^>]*>[\s\S]*?<\/tbody>/iu;

const celdasDe = (fila: string): readonly string[] =>
  [...fila.matchAll(CELDA)].map(([, , , dentro]) => textoDe(dentro ?? ''));

export function leerTabla(html: string): TablaImpresa {
  return {
    cabeceras: celdasDe(CABEZA.exec(html)?.[0] ?? ''),
    rotulos: [...(CUERPO.exec(html)?.[0] ?? '').matchAll(FILA)].map(
      ([, , dentro]) => celdasDe(dentro ?? '')[0] ?? '',
    ),
  };
}

/** El `id` del papel de una fila o de una celda. Una columna se nombra por su lugar: la cabecera puede llevar de todo. */
const idDePapel = (tabla: TablaExplicada, fila: FilaExplicada, columna: number): string =>
  `${tabla.id}--${fila.id}${columna === 0 ? '' : `--${columna}`}`;

/** Dónde está el papel de cada clave: «cli» y «cli/Quién lo impide». */
export function idsDePapeles(
  tabla: TablaExplicada,
  { cabeceras }: TablaImpresa,
): ReadonlyMap<string, string> {
  return new Map(
    tabla.filas.flatMap((fila) => [
      [fila.id, idDePapel(tabla, fila, 0)] as const,
      ...(fila.celdas ?? []).map(
        (celda) =>
          [
            claveDeCelda(fila, celda),
            idDePapel(tabla, fila, cabeceras.indexOf(comoSeLee(celda.columna))),
          ] as const,
      ),
    ]),
  );
}

const escapar = (texto: string): string =>
  texto.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

/** Un botón no puede llevar un enlace dentro. Si la celda tiene uno, el botón va detrás, en la esquina. */
function conBoton(dentro: string, papel: string): string {
  const abre = `<button type="button" class="ed-toca" popovertarget="${papel}"`;
  return /<a\b/iu.test(dentro)
    ? `${dentro}${abre} data-esquina aria-label="Por qué: ${escapar(textoDe(dentro))}"></button>`
    : `${abre}>${dentro.trim()}</button>`;
}

/** Pone un botón en la primera celda de cada fila y en las que tienen su propia explicación. */
export function ponerBotones(html: string, tabla: TablaExplicada): string {
  const impresa = leerTabla(html);
  const ids = new Set(idsDePapeles(tabla, impresa).values());
  const porRotulo = new Map(tabla.filas.map((fila) => [comoSeLee(fila.rotulo), fila]));
  return html.replace(CUERPO, (cuerpo) =>
    cuerpo.replace(FILA, (entera: string, atributos: string, dentro: string) => {
      const fila = porRotulo.get(celdasDe(dentro)[0] ?? '');
      if (fila === undefined) return entera;
      let columna = -1;
      const celdas = dentro.replace(
        CELDA,
        (celda: string, etiqueta: string, suyos: string, contenido: string) => {
          columna += 1;
          const papel = idDePapel(tabla, fila, columna);
          return ids.has(papel)
            ? `<${etiqueta}${suyos} data-papel="${papel}">${conBoton(contenido, papel)}</${etiqueta}>`
            : celda;
        },
      );
      return `<tr${atributos} data-papel="${idDePapel(tabla, fila, 0)}">${celdas}</tr>`;
    }),
  );
}
