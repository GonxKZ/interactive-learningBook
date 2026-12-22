/**
 * El programa de una disección, en HTML: cada pieza es un trozo que se toca, y dentro van las suyas.
 *
 * Se escribe a mano y no con componentes: dentro de `<pre>` cada espacio cuenta, y así ninguno se cuela
 * entre dos etiquetas. Lleva los colores del código del libro.
 */
import type { Trozo } from '#dominio/anatomia/trocear.ts';
import type { LineaColoreada, TrozoColoreado } from '../evidencia/codigo/colorear.ts';
import { escapar, trozosHtml } from '../evidencia/codigo/html.ts';

interface Mancha extends TrozoColoreado {
  readonly desde: number;
}

/** Las líneas coloreadas, seguidas y con la posición de cada mancha de color en el texto entero. */
function manchasDe(lineas: readonly LineaColoreada[]): readonly Mancha[] {
  let desde = 0;
  return lineas.flatMap((linea) => {
    const suyas = [...linea, { texto: '\n', clase: null }].map((trozo) => {
      const mancha = { ...trozo, desde };
      desde += trozo.texto.length;
      return mancha;
    });
    return suyas;
  });
}

export function listadoHtml(trozos: readonly Trozo[], lineas: readonly LineaColoreada[]): string {
  const manchas = manchasDe(lineas);
  const pintar = (desde: number, hasta: number): string =>
    trozosHtml(
      manchas.flatMap(({ texto, clase, desde: inicio }) => {
        const visto = texto.slice(Math.max(0, desde - inicio), Math.max(0, hasta - inicio));
        return visto === '' ? [] : [{ texto: visto, clase }];
      }),
    );
  const escribir = (trozo: Trozo): string => {
    if (trozo.clase === 'texto') return pintar(trozo.desde, trozo.hasta);
    const { id, repetida, renglones, dentro } = trozo;
    const tieneDentro = dentro.some(({ clase }) => clase === 'pieza');
    const atributos = [
      `class="trozo" data-pieza="${escapar(id)}"`,
      ...(repetida ? ['data-repetida'] : []),
      ...(renglones === null ? [] : ['data-renglones']),
      ...(tieneDentro ? ['data-con-partes'] : []),
    ].join(' ');
    return `<span ${atributos}><span>${dentro.map(escribir).join('')}</span></span>`;
  };
  return trozos.map(escribir).join('');
}
