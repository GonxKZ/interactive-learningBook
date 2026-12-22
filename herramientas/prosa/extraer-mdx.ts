/**
 * Lee el texto visible de un capítulo en MDX, o de un documento en Markdown, y lo traduce a bloques
 * para la revisión de estilo. Cada pieza queda colocada en su sitio exacto del archivo.
 *
 * Se lee lo que ve el lector: párrafos, titulares, listas, tablas y el texto de los componentes, junto
 * con sus atributos visibles (`titulo`, `pregunta`, `adelanto`). No se leen el código, las fórmulas, las
 * citas en bloque ni los componentes que solo muestran datos.
 */
import type {
  Bloque,
  ClaseDeBloque,
  ComentarioDeRevision,
  Documento,
  Pieza,
} from '#dominio/prosa/documento.ts';
import remarkFrontmatter from 'remark-frontmatter';
import remarkMath from 'remark-math';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { piezasDe, piezasDeMarcado, recortar, type Marcas } from './piezas.ts';

const PROCESADOR_MDX = unified()
  .use(remarkParse)
  .use(remarkMdx)
  .use(remarkMath)
  .use(remarkFrontmatter, ['yaml']);
const PROCESADOR_MD = unified().use(remarkParse).use(remarkMath).use(remarkFrontmatter, ['yaml']);

type Raiz = ReturnType<typeof PROCESADOR_MDX.parse>;
type NodoDeBloque = Raiz['children'][number];
type Parrafo = Extract<NodoDeBloque, { type: 'paragraph' }>;
type NodoEnLinea = Parrafo['children'][number];
type ComponenteEnBloque = Extract<NodoDeBloque, { type: 'mdxJsxFlowElement' }>;
type ComponenteEnLinea = Extract<NodoEnLinea, { type: 'mdxJsxTextElement' }>;
type Componente = ComponenteEnBloque | ComponenteEnLinea;

interface Situado {
  readonly position?:
    | {
        readonly start: { readonly offset?: number | undefined };
        readonly end: { readonly offset?: number | undefined };
      }
    | undefined;
}

interface Rango {
  readonly inicio: number;
  readonly fin: number;
}

const rangoDe = (nodo: Situado): Rango => ({
  inicio: nodo.position?.start.offset ?? 0,
  fin: nodo.position?.end.offset ?? 0,
});

/** Componentes que no llevan prosa: muestran datos, código o una llamada a una fuente. */
const SIN_PROSA = new Set([
  'F',
  'Desarrolla',
  'Lamina',
  'Diseccion',
  'Ejecucion',
  'RayosX',
  'Laboratorio',
  'Instrumento',
  'Secuencia',
  'Bytes',
  'Ecuacion',
  'Cronologia',
  'Codigo',
  'Salida',
  'Medicion',
  'Mito',
]);

/** Componentes que, aunque se escriban en una sola línea, son un bloque aparte y no parte de una frase. */
const BLOQUES_EN_UNA_LINEA = new Set([
  'Opcion',
  'Respuesta',
  'Pista',
  'Solucion',
  'Nota',
  'Comparativa',
  'Ejercicio',
  'Predice',
]);

/** Los que llevan una palabra a su ficha. */
const ENLAZAN = new Set(['T', 'Define']);

/** Atributos que se ven en la página, y qué clase de bloque son. */
const ATRIBUTOS_VISIBLES: ReadonlyMap<string, ClaseDeBloque> = new Map([
  ['titulo', 'titulo'],
  ['pregunta', 'dato'],
  ['adelanto', 'dato'],
]);

const claseDeComponente = (nombre: string | null): ClaseDeBloque =>
  nombre === 'Opcion' ? 'rotulo' : 'parrafo';

const FILA_DE_GUIONES = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/u;
const CELDA_DE_GUIONES = /^\s*:?-+:?\s*$/u;
const COMENTARIO_MDX = /^\s*\/\*([^]*)\*\/\s*$/u;
const COMENTARIO_HTML = /^\s*<!--([^]*)-->\s*$/u;

interface Lugar {
  readonly clase: ClaseDeBloque;
  readonly grupo?: number;
  readonly presenta?: boolean;
}

/** Lo que puede ir entre dos bloques sin que el lector lo vea: los comentarios. */
const INVISIBLES: ReadonlySet<string> = new Set(['mdxFlowExpression', 'html']);
/** Lo que, puesto detrás de un párrafo, sigue siendo texto: el párrafo no lo presenta. */
const MAS_TEXTO: ReadonlySet<string> = new Set(['paragraph', 'heading', 'thematicBreak']);

/** Si lo primero que se ve después del nodo es un programa, una cita, una lista o un componente. */
function presentaAlgo(hijos: readonly NodoDeBloque[], indice: number): boolean {
  const siguiente = hijos.slice(indice + 1).find((hijo) => !INVISIBLES.has(hijo.type));
  return siguiente !== undefined && !MAS_TEXTO.has(siguiente.type);
}

class Lector {
  readonly bloques: Bloque[] = [];
  readonly comentarios: ComentarioDeRevision[] = [];
  private grupos = 0;

  private readonly fuente: string;

  constructor(fuente: string) {
    this.fuente = fuente;
  }

  nuevoGrupo(): number {
    this.grupos += 1;
    return this.grupos;
  }

  agregar(
    clase: ClaseDeBloque,
    piezas: readonly Pieza[],
    rango: Rango,
    extra: Partial<Lugar> & { nivel?: number },
  ): void {
    const visibles = recortar(piezas);
    if (visibles.every((pieza) => pieza.texto.trim() === '')) return;
    this.bloques.push({
      clase,
      piezas: visibles,
      inicio: rango.inicio,
      fin: rango.fin,
      ...(extra.nivel === undefined ? {} : { nivel: extra.nivel }),
      ...(extra.grupo === undefined ? {} : { grupo: extra.grupo }),
      ...(extra.presenta === true ? { presenta: true } : {}),
    });
  }

  comentario(valor: string, nodo: Situado, alcance: Rango, patron: RegExp): void {
    const dentro = patron.exec(valor)?.[1];
    if (dentro === undefined) return;
    this.comentarios.push({ texto: dentro, ...rangoDe(nodo), alcance });
  }

  bloquesDe(hijos: readonly NodoDeBloque[], padre: Rango, lugar: Lugar): void {
    hijos.forEach((nodo, indice) => {
      const siguiente = hijos[indice + 1];
      const alcance = siguiente === undefined ? padre : rangoDe(siguiente);
      switch (nodo.type) {
        case 'heading':
          this.agregar('titulo', this.enLinea(nodo.children, {}, rangoDe(nodo)), rangoDe(nodo), {
            nivel: nodo.depth,
          });
          break;
        case 'paragraph':
          this.parrafo(nodo, presentaAlgo(hijos, indice) ? { ...lugar, presenta: true } : lugar);
          break;
        case 'list': {
          const grupo = this.nuevoGrupo();
          for (const punto of nodo.children)
            this.bloquesDe(punto.children, rangoDe(punto), { clase: 'elemento', grupo });
          break;
        }
        case 'thematicBreak':
          this.bloques.push({ clase: 'separador', piezas: [], ...rangoDe(nodo) });
          break;
        case 'mdxJsxFlowElement':
          this.componente(nodo, lugar);
          break;
        case 'mdxFlowExpression':
          this.comentario(nodo.value, nodo, alcance, COMENTARIO_MDX);
          break;
        case 'html':
          this.comentario(nodo.value, nodo, alcance, COMENTARIO_HTML);
          break;
        // No son prosa del autor (citas textuales, código, fórmulas, importaciones y metadatos), o solo
        // aparecen dentro de un párrafo, de una lista o de una tabla, y allí se leen.
        case 'blockquote':
        case 'code':
        case 'math':
        case 'mdxjsEsm':
        case 'yaml':
        case 'definition':
        case 'footnoteDefinition':
        case 'listItem':
        case 'table':
        case 'tableRow':
        case 'tableCell':
        case 'text':
        case 'break':
        case 'emphasis':
        case 'strong':
        case 'delete':
        case 'inlineCode':
        case 'inlineMath':
        case 'link':
        case 'linkReference':
        case 'image':
        case 'imageReference':
        case 'footnoteReference':
        case 'mdxJsxTextElement':
        case 'mdxTextExpression':
          break;
      }
    });
  }

  private componente(nodo: ComponenteEnBloque, lugar: Lugar): void {
    if (SIN_PROSA.has(nodo.name ?? '')) return;
    this.atributos(nodo);
    const clase = nodo.name === 'Opcion' ? 'rotulo' : lugar.clase === 'rotulo' ? 'parrafo' : lugar.clase;
    this.bloquesDe(nodo.children, rangoDe(nodo), { ...lugar, clase });
  }

  private atributos(nodo: Componente): void {
    for (const atributo of nodo.attributes) {
      if (atributo.type !== 'mdxJsxAttribute' || typeof atributo.value !== 'string') continue;
      const clase = ATRIBUTOS_VISIBLES.get(atributo.name);
      if (clase === undefined) continue;
      const rango = rangoDe(atributo);
      const comilla = /=\s*["']/u.exec(this.fuente.slice(rango.inicio, rango.fin));
      const inicio = comilla === null ? rango.inicio : rango.inicio + comilla.index + comilla[0].length;
      this.agregar(clase, piezasDeMarcado(atributo.value, this.fuente, inicio), rango, {});
    }
  }

  private parrafo(nodo: Parrafo, lugar: Lugar): void {
    const rango = rangoDe(nodo);
    const lineas = this.fuente.slice(rango.inicio, rango.fin).split('\n');
    if (lineas.length >= 2 && lineas[0]?.includes('|') === true && FILA_DE_GUIONES.test(lineas[1] ?? '')) {
      this.tabla(this.enLinea(nodo.children, {}, rango));
      return;
    }
    const pendientes: NodoEnLinea[] = [];
    const cerrar = (): void => {
      const [primero] = pendientes;
      const ultimo = pendientes.at(-1);
      if (primero !== undefined && ultimo !== undefined) {
        const piezas = this.enLinea(pendientes, {}, rango);
        this.agregar(
          lugar.clase,
          piezas,
          { inicio: rangoDe(primero).inicio, fin: rangoDe(ultimo).fin },
          lugar,
        );
      }
      pendientes.length = 0;
    };
    const atributosPendientes: Componente[] = [];
    for (const hijo of nodo.children) {
      if (hijo.type === 'mdxJsxTextElement' && BLOQUES_EN_UNA_LINEA.has(hijo.name ?? '')) {
        cerrar();
        this.atributos(hijo);
        this.agregar(claseDeComponente(hijo.name), this.enLinea(hijo.children, {}, rango), rangoDe(hijo), {});
      } else {
        pendientes.push(hijo);
        if (hijo.type === 'mdxJsxTextElement') atributosPendientes.push(hijo);
      }
    }
    cerrar();
    for (const componente of atributosPendientes) this.atributos(componente);
  }

  /** Las piezas de un trozo de frase. Los comentarios que hay dentro se aplican a todo el párrafo. */
  private enLinea(nodos: readonly NodoEnLinea[], marcas: Marcas, parrafo: Rango): Pieza[] {
    return nodos.flatMap((nodo): Pieza[] => {
      const rango = rangoDe(nodo);
      switch (nodo.type) {
        case 'text':
          return piezasDe('texto', nodo.value, this.fuente, rango.inicio, marcas);
        case 'inlineCode':
          return piezasDe('codigo', nodo.value, this.fuente, rango.inicio, marcas);
        case 'inlineMath':
          return piezasDe('formula', nodo.value, this.fuente, rango.inicio, marcas);
        case 'strong':
          return this.enLinea(nodo.children, { ...marcas, negrita: true }, parrafo);
        case 'emphasis':
          return this.enLinea(nodo.children, { ...marcas, cursiva: true }, parrafo);
        case 'link':
        case 'linkReference':
          return this.enLinea(nodo.children, marcas, parrafo);
        case 'break':
          return [{ clase: 'texto', texto: '\n', inicio: rango.inicio }];
        case 'mdxJsxTextElement':
          if (SIN_PROSA.has(nodo.name ?? '')) return [];
          return this.enLinea(
            nodo.children,
            ENLAZAN.has(nodo.name ?? '') ? { ...marcas, enlazada: true } : marcas,
            parrafo,
          );
        case 'mdxTextExpression':
          this.comentario(nodo.value, nodo, parrafo, COMENTARIO_MDX);
          return [];
        case 'html':
          this.comentario(nodo.value, nodo, parrafo, COMENTARIO_HTML);
          return [];
        case 'delete':
          return this.enLinea(nodo.children, marcas, parrafo);
        case 'image':
        case 'imageReference':
        case 'footnoteReference':
          return [];
      }
    });
  }

  /** Una tabla escrita con barras: cada celda es un bloque y la fila de guiones no cuenta. */
  private tabla(piezas: readonly Pieza[]): void {
    const grupo = this.nuevoGrupo();
    const filas: Pieza[][][] = [[[]]];
    const celdaActual = (): Pieza[] => filas.at(-1)?.at(-1) ?? [];
    for (const pieza of piezas) {
      if (pieza.clase !== 'texto') {
        celdaActual().push(pieza);
        continue;
      }
      let desde = 0;
      for (let indice = 0; indice <= pieza.texto.length; indice += 1) {
        const caracter = pieza.texto.charAt(indice);
        if (indice < pieza.texto.length && caracter !== '|' && caracter !== '\n') continue;
        if (indice > desde) {
          celdaActual().push({
            ...pieza,
            texto: pieza.texto.slice(desde, indice),
            inicio: pieza.inicio + desde,
          });
        }
        if (caracter === '|') filas.at(-1)?.push([]);
        if (caracter === '\n') filas.push([[]]);
        desde = indice + 1;
      }
    }
    for (const fila of filas) {
      const celdas = fila.map((celda) => recortar(celda));
      if (celdas[0]?.length === 0) celdas.shift();
      if (celdas.at(-1)?.length === 0) celdas.pop();
      if (celdas.every((celda) => CELDA_DE_GUIONES.test(celda.map(({ texto }) => texto).join('')))) continue;
      for (const celda of celdas) {
        const [primera] = celda;
        const ultima = celda.at(-1);
        if (primera === undefined || ultima === undefined) continue;
        this.agregar(
          'celda',
          celda,
          { inicio: primera.inicio, fin: ultima.inicio + ultima.texto.length },
          { grupo },
        );
      }
    }
  }
}

export interface OpcionesDeLectura {
  readonly formato: 'mdx' | 'md';
  /** Nivel del titular que la página pone encima: 1 en un capítulo, 0 en un documento con título propio. */
  readonly nivelDePartida: number;
}

export function extraerMdx(fuente: string, opciones: OpcionesDeLectura): Documento {
  const procesador = opciones.formato === 'mdx' ? PROCESADOR_MDX : PROCESADOR_MD;
  const raiz = procesador.parse(fuente);
  const lector = new Lector(fuente);
  lector.bloquesDe(raiz.children, rangoDe(raiz), { clase: 'parrafo' });
  return {
    bloques: lector.bloques,
    comentarios: lector.comentarios,
    nivelDePartida: opciones.nivelDePartida,
  };
}
