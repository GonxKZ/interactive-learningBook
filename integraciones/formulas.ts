/**
 * Dibuja con KaTeX, al construir, las fórmulas que se escriben en el texto entre dólares.
 *
 * Una fórmula mal escrita detiene la construcción y dice dónde está: el complemento habitual la habría
 * publicado en rojo. También la detiene lo que se publicaría mal sin que nadie lo viera: unos dólares
 * que no encierran una fórmula clara (`$HOME y $PATH`), un enlace dentro de una fórmula, una barra que
 * parte la celda de una tabla y una fórmula en un titular.
 *
 * El capítulo que lleva fórmulas, y solo ese, carga la hoja de estilos de KaTeX. Sin ella el navegador
 * enseñaría la fórmula dos veces, porque KaTeX escribe una versión para verla y otra para los lectores
 * de pantalla.
 */
import type { Element, Root, RootContent } from 'hast';
import { fromHtmlIsomorphic } from 'hast-util-from-html-isomorphic';
import katex from 'katex';
// Sus tipos añaden al árbol los nodos propios de MDX, como las importaciones.
import type {} from 'remark-mdx';
import { SKIP, visit } from 'unist-util-visit';
import type { VFile } from 'vfile';

const ESTILOS = '#ui/estilo/formulas.css';

/** `import '#ui/estilo/formulas.css'`, tal como lo entiende MDX. */
const IMPORTAR_ESTILOS: RootContent = {
  type: 'mdxjsEsm',
  value: `import '${ESTILOS}';`,
  data: {
    estree: {
      type: 'Program',
      sourceType: 'module',
      body: [
        {
          type: 'ImportDeclaration',
          specifiers: [],
          attributes: [],
          source: { type: 'Literal', value: ESTILOS, raw: `'${ESTILOS}'` },
        },
      ],
    },
  },
};

interface Formula {
  readonly tex: string;
  readonly enBloque: boolean;
}

/** `$…$` llega como `<code class="language-math">`; `$$…$$`, igual y dentro de un `<pre>`. */
function formulaDe(elemento: Element): Formula | null {
  const [primero] = elemento.children;
  const enBloque = elemento.tagName === 'pre' && primero?.type === 'element';
  const codigo = enBloque ? primero : elemento;
  const { className } = codigo.properties;
  if (codigo.tagName !== 'code' || !Array.isArray(className) || !className.includes('language-math')) {
    return null;
  }
  const tex = codigo.children.map((hijo) => (hijo.type === 'text' ? hijo.value : '')).join('');
  return { tex, enBloque };
}

/** Una letra o una cifra de cualquier alfabeto. */
const ALFANUMERICO = /^[\p{L}\p{N}]$/u;

/** Lo que, detrás de un dólar, empieza una variable de la terminal: `$HOME`, `$1`, `$(pwd)`, `$@`, `$#`, `$$`. */
const EMPIEZA_VARIABLE = /^[\p{L}\p{N}(@#$]$/u;

/** Una orden de TeX con lo que lleva entre llaves, como `\text{si}`: sus letras no son texto corriente. */
const ORDEN_DE_TEX = /\\[A-Za-z]+\*?(?:\{[^{}]*\})*/gu;

/** Dos palabras seguidas (`el que`), o dos números unidos por una conjunción (`5 y 10`). */
const TEXTO_CORRIENTE = /(?<!\p{L})\p{L}{2,}\s+\p{L}+|\d+[.,;]?\s+[yeou]\s+\d+/u;

/** Lo que hay entre los dólares y una fórmula no llevaría: comillas, una arroba o palabras. */
function restoDeTexto(tex: string): string | null {
  const signo = /["@]/u.exec(tex)?.[0];
  if (signo !== undefined) return `dentro hay «${signo}», que no es de una fórmula`;
  const texto = TEXTO_CORRIENTE.exec(tex.replace(ORDEN_DE_TEX, '·'))?.[0];
  return texto === undefined ? null : `dentro hay texto corriente: «${texto}»`;
}

/** Qué dólar está mal puesto, mirando solo lo que toca por dentro y por fuera; `null` si ninguno. */
function dolarMalPuesto(fuente: string, inicio: number, fin: number): string | null {
  const escrito = fuente.slice(inicio, fin);
  if (/^\$+\s/u.test(escrito)) return 'el dólar que la abre va seguido de un espacio';
  if (/\s\$+$/u.test(escrito)) return 'el dólar que la cierra va detrás de un espacio';
  const antes = fuente.charAt(inicio - 1);
  if (ALFANUMERICO.test(antes)) return `el dólar que la abre va pegado a «${antes}»`;
  const despues = fuente.charAt(fin);
  if (EMPIEZA_VARIABLE.test(despues)) return `el dólar que la cierra va pegado a «${despues}»`;
  const corte = /([/:])\$+$/u.exec(escrito)?.[1];
  return corte === undefined ? null : `el dólar que la cierra va detrás de «${corte}»`;
}

/**
 * Por qué lo escrito entre `inicio` y `fin` (dólares incluidos) no es una fórmula clara; `null` si lo es.
 * Sigue la regla de Pandoc y la endurece: cada dólar va pegado a la fórmula por dentro, por fuera no toca
 * una letra ni una cifra, el que cierra no empieza una variable ni corta una ruta, y dentro no hay texto
 * corriente. Así, ni `$HOME y $PATH`, ni `$(pwd)/$(whoami)`, ni `"$@" y "$*"`, ni `$5 y 10$`, ni `$$` de
 * Bash o de Makefile en línea pasan por fórmulas. Las fórmulas en bloque (`$$` en su propia línea) no
 * pasan por aquí.
 */
export function dolaresDudosos(fuente: string, inicio: number, fin: number): string | null {
  return dolarMalPuesto(fuente, inicio, fin) ?? restoDeTexto(fuente.slice(inicio, fin));
}

/** Los signos que una barra invertida escapa fuera de una fórmula o de un código: los de puntuación. */
const ESCAPABLE = /^[!-/:-@[-`{-~]$/u;

/** Cuántas veces seguidas está `signo` a partir de `desde`. */
function tramo(texto: string, desde: number, signo: string): number {
  let hasta = desde;
  while (texto.charAt(hasta) === signo) hasta += 1;
  return hasta - desde;
}

/** Dónde empieza, a partir de `desde`, el primer tramo de `signo` repetido justo `largo` veces; -1 si no hay. */
function cierre(texto: string, desde: number, signo: string, largo: number): number {
  let i = desde;
  while (i < texto.length) {
    const visto = tramo(texto, i, signo);
    if (visto === largo) return i;
    i += Math.max(visto, 1);
  }
  return -1;
}

/** Si la tabla, al partir la fila en celdas, cortaría `escrito`. `\|` no corta; `\\|` sí. */
function cortado(escrito: string): boolean {
  for (let i = 0; i < escrito.length; i += 1) {
    const signo = escrito.charAt(i);
    if (signo === '|') return true;
    const siguiente = escrito.charAt(i + 1);
    if (signo === '\\' && (siguiente === '\\' || siguiente === '|')) i += 1;
  }
  return false;
}

export interface BarraSuelta {
  /** La fórmula o el código, tal como está escrito. */
  readonly escrito: string;
  readonly es: 'formula' | 'codigo';
}

/**
 * En una fila de una tabla, la primera fórmula o el primer código en línea con una barra que parte la
 * celda. La tabla se reparte en celdas por sus barras antes de leer lo que hay dentro, así que esa barra
 * corta la fórmula o el código en dos y ninguno de los trozos se publica como tal. La fila se lee como la
 * lee Markdown: `\$` no abre nada, y dentro de una fórmula o de un código la barra invertida no escapa.
 * Unos dólares mal puestos se toman como texto. Si dentro hay palabras, la barra se avisa igual: la celda
 * ya se ha partido.
 */
export function barraQueParteLaCelda(fila: string): BarraSuelta | null {
  let i = 0;
  while (i < fila.length) {
    const signo = fila.charAt(i);
    if (signo === '\\') {
      i += ESCAPABLE.test(fila.charAt(i + 1)) ? 2 : 1;
    } else if (signo === '$' || signo === '`') {
      const largo = tramo(fila, i, signo);
      const donde = cierre(fila, i + largo, signo, largo);
      const hasta = donde + largo;
      if (donde === -1 || (signo === '$' && dolarMalPuesto(fila, i, hasta) !== null)) {
        i += largo;
      } else {
        const escrito = fila.slice(i, hasta);
        if (cortado(escrito)) return { escrito, es: signo === '$' ? 'formula' : 'codigo' };
        i = hasta;
      }
    } else {
      i += 1;
    }
  }
  return null;
}

/**
 * Dibuja una fórmula, o lanza si KaTeX no la entiende. `sinPermiso` son las órdenes que KaTeX solo
 * dibujaría con permiso, como `\href`: sin él no lanza, las escribe en rojo.
 */
export function dibujarFormula(
  tex: string,
  enBloque: boolean,
): { readonly html: string; readonly sinPermiso: readonly string[] } {
  const sinPermiso = new Set<string>();
  const html = katex.renderToString(tex, {
    displayMode: enBloque,
    throwOnError: true,
    strict: 'error',
    trust: ({ command }) => {
      sinPermiso.add(command);
      return false;
    },
  });
  return { html, sinPermiso: [...sinPermiso] };
}

const DONDE = { source: 'estratos', ruleId: 'formula' } as const;

function dibujar({ tex, enBloque }: Formula, elemento: Element, archivo: VFile): string {
  let dibujo: ReturnType<typeof dibujarFormula>;
  try {
    dibujo = dibujarFormula(tex, enBloque);
  } catch (error) {
    const motivo = error instanceof Error ? error.message : String(error);
    return archivo.fail(`La fórmula «${tex.trim()}» no se puede dibujar: ${motivo}`, {
      place: elemento.position,
      ...DONDE,
    });
  }
  const [orden] = dibujo.sinPermiso;
  if (orden !== undefined) {
    archivo.fail(
      `La fórmula «${tex.trim()}» usa ${orden}, que dentro de una fórmula no se dibuja. Pon el enlace o la imagen en el texto, fuera de los dólares`,
      { place: elemento.position, ...DONDE },
    );
  }
  return dibujo.html;
}

type Lugar = Element['position'];

interface Problema {
  readonly lugar: Lugar;
  readonly que: string;
  readonly arreglo: string;
}

const COMO_ESCRIBIR_DOLARES =
  'Si son los dólares de una orden o de un precio, escribe \\$ o pon la orden entre comillas invertidas. Si es una fórmula, escríbela como $x^2$: cada dólar pegado a ella y separado de las palabras de alrededor';

/** Lo que está escrito en `lugar`, o `null` si el árbol no lo sabe. */
function escritoEn(fuente: string, lugar: Lugar): string | null {
  const inicio = lugar?.start.offset;
  const fin = lugar?.end.offset;
  return inicio === undefined || fin === undefined ? null : fuente.slice(inicio, fin);
}

const esTitular = (elemento: Element): boolean => /^h[1-6]$/u.test(elemento.tagName);

function motivoDudoso(formula: Formula, lugar: Lugar, fuente: string): string | null {
  const inicio = lugar?.start.offset;
  const fin = lugar?.end.offset;
  return formula.enBloque || inicio === undefined || fin === undefined
    ? null
    : dolaresDudosos(fuente, inicio, fin);
}

function llevaFormulaClara(elemento: Element, fuente: string): boolean {
  let lleva = false;
  visit(elemento, 'element', (dentro) => {
    const formula = formulaDe(dentro);
    if (formula !== null && motivoDudoso(formula, dentro.position, fuente) === null) lleva = true;
  });
  return lleva;
}

const quitarCita = (linea: string): string => linea.replace(/^(?:\s*>\s*)+/u, '');

/** Si `linea` es la fila separadora de una tabla GFM (`|---|---|`, `---|---`, `| :--- |`, …). */
function esSeparadorDeTabla(linea: string): boolean {
  const limpia = linea.trim();
  if (!limpia.includes('|')) return false;
  const interior = limpia.replace(/^\|/u, '').replace(/\|$/u, '');
  const celdas = interior.split('|');
  return celdas.length > 0 && celdas.every((celda) => /^\s*:?-+:?\s*$/u.test(celda));
}

function lugarEnLinea(lugar: Lugar, desplazamiento: number): Lugar {
  if (lugar === undefined || desplazamiento === 0) return lugar;
  const linea = lugar.start.line + desplazamiento;
  return { start: { line: linea, column: 1 }, end: { line: linea, column: 1 } };
}

function problemaDeBarra(partida: BarraSuelta, lugar: Lugar): Problema {
  if (partida.es === 'formula') {
    return {
      lugar,
      que: `La fórmula «${partida.escrito}» lleva una «|», y en una tabla esa barra parte la celda en dos`,
      arreglo: 'Escríbela como \\vert, o como \\mid si se lee «tal que»',
    };
  }
  return {
    lugar,
    que: `El código «${partida.escrito}» lleva una «|», y en una tabla esa barra parte la celda en dos`,
    arreglo: 'Escríbela como \\|',
  };
}

/** Lo que se publicaría mal sin que ninguna fórmula falle al dibujarse, en el orden en que aparece. */
function problemasAlrededor(arbol: Root, fuente: string): readonly Problema[] {
  const problemas: Problema[] = [];
  visit(arbol, 'element', (elemento) => {
    const { position: lugar } = elemento;
    const escrito = escritoEn(fuente, lugar);
    if (esTitular(elemento)) {
      if (llevaFormulaClara(elemento, fuente)) {
        problemas.push({
          lugar,
          que: `El titular «${escrito?.trim() ?? ''}» lleva una fórmula, y en su dirección y en el índice saldría escrita tres veces seguidas`,
          arreglo: 'Saca la fórmula al texto del apartado y escribe el titular con palabras',
        });
        return SKIP;
      }
      return undefined;
    }
    if (elemento.tagName === 'tr' && escrito !== null) {
      const partida = barraQueParteLaCelda(escrito);
      if (partida !== null) problemas.push(problemaDeBarra(partida, lugar));
      return undefined;
    }
    if (elemento.tagName === 'p' && escrito !== null) {
      const lineas = escrito.split(/\r?\n/u);
      for (let i = 0; i + 1 < lineas.length; i += 1) {
        if (!esSeparadorDeTabla(quitarCita(lineas[i + 1] ?? ''))) continue;
        const partida = barraQueParteLaCelda(quitarCita(lineas[i] ?? ''));
        if (partida !== null) problemas.push(problemaDeBarra(partida, lugarEnLinea(lugar, i)));
      }
      return undefined;
    }
    const formula = formulaDe(elemento);
    if (formula === null) return undefined;
    const motivo = motivoDudoso(formula, lugar, fuente);
    if (motivo !== null) {
      problemas.push({
        lugar,
        que: `«${escrito ?? ''}» no es una fórmula clara: ${motivo}`,
        arreglo: COMO_ESCRIBIR_DOLARES,
      });
    }
    return SKIP;
  });
  return problemas;
}

/**
 * Detiene la construcción con el primer problema y la línea de cada uno de los demás. Cada arreglo se
 * dice una sola vez.
 */
function detener(archivo: VFile, [primero, ...resto]: readonly Problema[]): void {
  if (primero === undefined) return;
  const dichos = new Set([primero.arreglo]);
  const demas = resto.map(({ lugar, que, arreglo }) => {
    const nuevo = !dichos.has(arreglo);
    dichos.add(arreglo);
    return `\n· Línea ${String(lugar?.start.line ?? '¿?')}: ${que}${nuevo ? `. ${arreglo}` : ''}`;
  });
  const cabeza = `${primero.que}. ${primero.arreglo}`;
  archivo.fail(demas.length === 0 ? cabeza : `${cabeza}\nY en el mismo capítulo:${demas.join('')}`, {
    place: primero.lugar,
    ...DONDE,
  });
}

export function formulas(): (arbol: Root, archivo: VFile) => void {
  return (arbol, archivo) => {
    detener(archivo, problemasAlrededor(arbol, archivo.toString()));
    const dibujadas: Formula[] = [];
    visit(arbol, 'element', (elemento, indice, padre) => {
      const formula = formulaDe(elemento);
      if (formula === null || padre === undefined || indice === undefined) return undefined;
      dibujadas.push(formula);
      const html = fromHtmlIsomorphic(dibujar(formula, elemento, archivo), { fragment: true });
      const dibujo = html.children.filter((nodo) => nodo.type === 'element');
      padre.children.splice(indice, 1, ...dibujo);
      return [SKIP, indice + dibujo.length];
    });
    if (dibujadas.length > 0) arbol.children.unshift(IMPORTAR_ESTILOS);
  };
}
