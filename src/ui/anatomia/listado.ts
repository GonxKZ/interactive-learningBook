/**
 * El programa de una disección, en HTML: cada pieza es un trozo que se toca, y dentro van las suyas.
 *
 * Cada línea va en su bloque, para que la que no cabe siga debajo con su sangría. Una pieza de líneas enteras las
 * lleva dentro, y también su llave, que así mide lo que ocupan. La que empieza o acaba a mitad de una línea se escribe
 * en varios trozos, uno por línea.
 *
 * Se escribe a mano y no con componentes: dentro de `<pre>` cada espacio cuenta, y así ninguno se cuela
 * entre dos etiquetas. Lleva los colores del código del libro.
 */
import type { Trozo } from '#dominio/anatomia/trocear.ts';
import type { LineaColoreada, TrozoColoreado } from '../evidencia/codigo/colorear.ts';
import { escapar, trozosHtml } from '../evidencia/codigo/html.ts';

type Pieza = Extract<Trozo, { clase: 'pieza' }>;

interface Mancha extends TrozoColoreado {
  readonly desde: number;
}

/** Donde una línea se puede partir. No sale en ningún programa: se cambia por `<wbr>` al escribir. */
const SE_PARTE = '\u200B';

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

const blancosDe = (texto: string): number => /^[ \t]*/u.exec(texto)?.[0].length ?? 0;

/**
 * Las letras sin ningún espacio que caben en la hoja más estrecha, la de un móvil de 320 px, con una sangría de cuatro.
 * Con la letra del libro caben 36. Con la de repuesto, que es más ancha, 32.
 */
export const PALABRA_LARGA = 32;
const CON_SANGRIA = 4;
/** El nombre de una instrucción de la GPU va por partes, separadas por puntos: `mma.sync.aligned.m16n8k16.row.col.f32`. */
const INSTRUCCION = /^\w+(?:\.\w+)+[,;]?$/u;

/**
 * Dónde se puede partir una línea: detrás de un espacio y, en una palabra que no cabe en un móvil, detrás de una barra, de
 * un paréntesis que se abre, del `<` de una plantilla o de un `=`. Una instrucción, detrás de un punto. Si lo
 * que no cabe es una constante en mayúsculas, detrás de un guion bajo. En ningún otro sitio: `->`, `<<`, `==` y `!=` no se
 * separan nunca.
 */
export function cortesDe(texto: string): ReadonlySet<number> {
  const cortes = new Set<number>();
  for (const { 0: blancos, index } of texto.matchAll(/[ \t]+/gu)) cortes.add(index + blancos.length);
  for (const { 0: palabra, index } of texto.matchAll(/\S+/gu)) {
    const sangria = blancosDe(
      texto.slice(texto.lastIndexOf('\n', index) + 1, index).replaceAll('\t', '    '),
    );
    if (palabra.length + Math.max(0, sangria - CON_SANGRIA) <= PALABRA_LARGA) continue;
    const donde = INSTRUCCION.test(palabra)
      ? /\.(?=\w)/gu
      : /\/(?=[^/])|\((?=[^)])|(?<!<)<(?![<=>])|(?<![=!<>])=(?!=)/gu;
    for (const corte of palabra.matchAll(donde)) cortes.add(index + corte.index + 1);
    for (const { 0: constante, index: dentro } of palabra.matchAll(/\b[A-Z][A-Z\d_]*\b/gu)) {
      if (constante.length + Math.max(0, sangria - CON_SANGRIA) <= PALABRA_LARGA) continue;
      for (const corte of constante.matchAll(/_(?=[A-Z\d])/gu)) cortes.add(index + dentro + corte.index + 1);
    }
  }
  return cortes;
}

export function listadoHtml(trozos: readonly Trozo[], lineas: readonly LineaColoreada[]): string {
  const manchas = manchasDe(lineas);
  const texto = manchas.map((mancha) => mancha.texto).join('');
  const cortes = cortesDe(texto);
  const principioDe = (lugar: number): number => texto.slice(0, lugar).lastIndexOf('\n') + 1;
  const finDe = (lugar: number): number => {
    const salto = texto.indexOf('\n', lugar);
    return salto === -1 ? texto.length : salto + 1;
  };

  const conCortes = (visto: string, principio: number): string =>
    Array.from(
      { length: visto.length },
      (_, i) => visto.charAt(i) + (cortes.has(principio + i + 1) ? SE_PARTE : ''),
    ).join('');
  const pintar = (desde: number, hasta: number): string =>
    trozosHtml(
      manchas.flatMap(({ texto: suyo, clase, desde: inicio }) => {
        const principio = Math.max(0, desde - inicio);
        const visto = suyo.slice(principio, Math.max(0, hasta - inicio));
        return visto === '' ? [] : [{ texto: conCortes(visto, inicio + principio), clase }];
      }),
    ).replaceAll(SE_PARTE, '<wbr>');

  const atributosDe = ({ id, repetida, dentro }: Pieza, sigue = false): string =>
    [
      `class="trozo" data-pieza="${escapar(id)}"`,
      ...(repetida || sigue ? ['data-repetida'] : []),
      ...(sigue ? ['data-sigue'] : []),
      ...(dentro.some(({ clase }) => clase === 'pieza') ? ['data-con-partes'] : []),
    ].join(' ');

  /** Lo que hay entre dos sitios de una misma línea, sin su sangría. */
  const enLaLinea = (dentro: readonly Trozo[], desde: number, hasta: number): string => {
    let html = '';
    let contado = desde;
    for (const trozo of dentro) {
      const sigue = trozo.desde < principioDe(desde);
      const suyo = Math.max(desde, trozo.desde);
      const fin = Math.min(hasta, trozo.hasta);
      if (trozo.clase === 'texto' || suyo >= fin || texto.slice(suyo, fin) === '\n') continue;
      html += `${pintar(contado, suyo)}<span ${atributosDe(trozo, sigue)}><span>${enLaLinea(trozo.dentro, suyo, fin)}</span></span>`;
      contado = fin;
    }
    return html + pintar(contado, hasta);
  };

  const lineasSueltas = (dentro: readonly Trozo[], desde: number, hasta: number): string => {
    let html = '';
    for (let inicio = desde; inicio < hasta; inicio = finDe(inicio)) {
      const fin = Math.min(hasta, finDe(inicio));
      const letra = inicio + blancosDe(texto.slice(inicio, fin));
      const blancos = texto.slice(inicio, letra);
      const [estilo, sangria] =
        blancos === ''
          ? ['', '']
          : [
              ` style="--sangria:${String(blancos.replaceAll('\t', '    ').length)}"`,
              `<span class="sangria">${blancos}</span>`,
            ];
      html += `<span class="renglon"${estilo}>${sangria}${enLaLinea(dentro, letra, fin)}</span>`;
    }
    return html;
  };

  /** Líneas enteras. `nivel` es cuántas llaves las rodean. */
  const enLineas = (dentro: readonly Trozo[], desde: number, hasta: number, nivel: number): string => {
    let html = '';
    let contado = desde;
    for (const trozo of dentro) {
      if (trozo.clase === 'texto' || trozo.renglones === null) continue;
      const [inicio, fin] = [principioDe(trozo.desde), Math.min(hasta, finDe(trozo.hasta))];
      html += [
        lineasSueltas(dentro, contado, inicio),
        `<span ${atributosDe(trozo)} data-renglones>`,
        `<span>${enLineas(trozo.dentro, inicio, fin, nivel + 1)}</span>`,
        `<i class="llave" data-pieza="${escapar(trozo.id)}" style="--nivel:${String(nivel)}" aria-hidden="true"></i>`,
        '</span>',
      ].join('');
      contado = fin;
    }
    return html + lineasSueltas(dentro, contado, hasta);
  };

  return enLineas(trozos, 0, trozos.at(-1)?.hasta ?? 0, 0);
}
