/**
 * El grabado pequeño de una lámina, en su propio archivo. Es el mismo montaje del capítulo, visto desde donde lo ve
 * una página estrecha y rayado para el tamaño al que se imprime en el índice. Solo se usa al construir.
 *
 * Va en un archivo por papel, claro y oscuro: dentro de un `<img>` no llegan los colores de la página, y el rayado de
 * un papel oscuro es otro (véase `ui/libro/estampa.css`).
 */
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';
import { grabar } from '#dominio/grabado/grabar.ts';
import { conPoses } from '#dominio/libro/recorrido.ts';
import tokens from '#ui/estilo/tokens.css?raw';
import estampa from '#ui/libro/estampa.css?raw';
import { levantadaDe } from '#ui/libro/guiones.ts';

/** En puntos del grabado. Lo que mide en la página lo pone `indice.css`, con la misma proporción. */
export const PEQUENO = { ancho: 280, alto: 210 } as const;
/** El de la portadilla, a media página. */
export const FRONTISPICIO = { id: 'lam-celda-sram-de-seis-transistores', ancho: 520, alto: 390 } as const;

export const PAPELES_DEL_LIBRO = ['claro', 'oscuro'] as const;
export type PapelDelLibro = (typeof PAPELES_DEL_LIBRO)[number];

const sinComentarios = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//gu, '').replace(/\s+/gu, ' ');
const TOKENS = sinComentarios(tokens);
const ESTAMPA = sinComentarios(estampa);

function token(nombre: string): string {
  const valor = new RegExp(`${nombre}: ([^;]+);`, 'u').exec(TOKENS)?.[1];
  if (valor === undefined) throw new Error(`En tokens.css no está «${nombre}»`);
  return `${nombre}:${valor}`;
}

function colores(papel: PapelDelLibro, volumen: NumeroDeVolumen): string {
  const tono = token(`--tono-v${volumen}`).split(':')[1];
  const suyos = [token('--papel'), token('--tinta'), token('--croma-volumen'), token('--acento')].join(';');
  const esquema = papel === 'claro' ? 'light' : 'dark';
  return `:root{color-scheme:${esquema};${suyos};--tono:${tono};--croma:var(--croma-volumen);--letra-codigo:monospace}`;
}

/** Lo mínimo que ha de medir una letra, en puntos. Más pequeña no se lee y ensucia el dibujo. */
const LETRA_MINIMA = 5;

const sinLetraIlegible = (svg: string): string =>
  svg.replace(/<text [^>]*?matrix\((?<matriz>[^)]*)\)[^>]*>[^<]*<\/text>/gu, (letrero, matriz: string) => {
    const [a = 0, b = 0, c = 0, d = 0] = matriz.split(' ').map(Number);
    return 100 * Math.min(Math.hypot(a, b), Math.hypot(c, d)) < LETRA_MINIMA ? '' : letrero;
  });

/** El archivo SVG, o `null` si la lámina no tiene montaje que grabar. */
export function grabadoPequeno(
  lamina: Lamina,
  papel: PapelDelLibro,
  volumen: NumeroDeVolumen,
  { ancho, alto }: { readonly ancho: number; readonly alto: number } = PEQUENO,
): string | null {
  const levantada = levantadaDe(lamina);
  if (levantada === null) return null;
  const { guion } = levantada;
  const { svg } = grabar(conPoses(guion.montajeEn(0), [guion.reposo.estrecho]), { ancho, alto, titulo: '' });
  const [entrada = '', trazo = '', ventana = ''] =
    /^<svg [^>]*?(stroke-width="[^"]*") (viewBox="[^"]*")[^>]*>/u.exec(svg) ?? [];
  if (entrada === '') throw new Error(`El grabado de «${lamina.id}» no empieza como se espera`);
  const cuerpo = sinLetraIlegible(svg.slice(entrada.length, -'</svg>'.length)).replace(
    / data-pieza="[^"]*"/gu,
    '',
  );
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" data-tema="${papel}" width="${ancho}" height="${alto}" ${ventana}>` +
    `<style><![CDATA[${colores(papel, volumen)}${ESTAMPA}]]></style><g class="estampa" ${trazo}>${cuerpo}</g></svg>`
  );
}
