/**
 * Lee un capítulo MDX sin ejecutarlo: sus titulares, sus apartados y los componentes que usa.
 *
 * Los identificadores de los apartados son los mismos que Astro pone en el HTML (ver `titulares.ts`).
 * Los atributos se leen tal como están escritos; una expresión que solo se sabría ejecutando el capítulo
 * se entrega como `null` para que quien compruebe pueda decirlo.
 */
import { esNombreDeApartado } from '#aplicacion/direcciones.ts';
import type { IdCapitulo, IdSeccion } from '#dominio/compartido/identificadores.ts';
import type { Aparicion, DefectoDeTexto, ValorDeAtributo } from '#dominio/conexiones/capitulo.ts';
import type { Seccion } from '#dominio/conexiones/sentidos.ts';
import type { EnlaceACapitulo } from '#dominio/curriculo/titulos.ts';
import type { Prosa } from '#dominio/curriculo/vocabulario.ts';
import { analizador } from './mdast.ts';
import type { AtributoJsx, Frase, Nodo, Raiz, Titular as TitularMd } from './mdast.ts';
import {
  esNotaAlPie,
  identificadores,
  marcarLlamadasANotas,
  NotasAlPie,
  prepararTitular,
} from './titulares.ts';
import type { ElementoHtml } from './titulares.ts';

export interface Titular {
  readonly nivel: number;
  /** Texto visible, sin expresiones ni llamadas a notas. */
  readonly texto: string;
  /** El que Astro pone en el HTML. Vacío si no tiene ni letras ni cifras. */
  readonly id: string;
  readonly linea: number;
}

/** Un `<Desarrolla tema>` y las palabras de prosa que lo siguen hasta el siguiente apartado. */
export interface Desarrollo {
  readonly tema: string;
  readonly palabras: number;
  readonly linea: number;
}

/** Un trozo de prosa, y cuántos componentes han salido antes: así se sabe qué ha leído ya el lector. */
export interface TrozoDeProsa extends Prosa {
  readonly tras: number;
}

export interface CapituloLeido {
  /** Falso si el MDX no se puede leer. Entonces lo demás va vacío, salvo el defecto que lo explica. */
  readonly legible: boolean;
  readonly titulares: readonly Titular[];
  /** Los `##` y `###` que no están dentro de nada, en orden de lectura. */
  readonly secciones: readonly Seccion[];
  readonly apariciones: readonly Aparicion[];
  /** Cada tema que el texto reclama, en orden. Solo los que tienen el tema escrito tal cual. */
  readonly desarrollos: readonly Desarrollo[];
  /** Lo que se lee de corrido: sin titulares, código, citas ni lo que ya está enlazado. */
  readonly prosa: readonly TrozoDeProsa[];
  /** Lo que el autor deja sin enlazar a propósito, con `{/* sin enlazar: tipo nuevo *\/}`. */
  readonly sinEnlazar: readonly string[];
  /** Cada `<C>` y cómo se lee. */
  readonly enlaces: readonly EnlaceACapitulo[];
  readonly defectos: readonly DefectoDeTexto[];
}

/** Dentro de estos, las palabras ya llevan a algún sitio o no las ha escrito el autor. */
const NO_ES_PROSA: ReadonlySet<string> = new Set(['T', 'Define', 'C', 'F', 'Codigo', 'Salida', 'Bytes']);
const SIN_ENLAZAR = /^\s*\/\*\s*sin enlazar:(.*)\*\/\s*$/su;

const ABRE_PARRAFO: ReadonlySet<string> = new Set(['paragraph', 'heading']);
/**
 * Lo escrito acaba en algo que no cierra la frase, aunque detrás se abran unas comillas o un paréntesis. Una tabla se
 * lee aquí como un párrafo con barras, y cada barra empieza una casilla.
 */
const EN_MITAD_DE_LA_FRASE = /[^\s.?!…|«"“¿¡(][\s«"“¿¡(]*$/u;

/** Una palabra: letras o cifras, con guiones o apóstrofos dentro. */
const PALABRA = /[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu;

type Programa = NonNullable<
  NonNullable<Extract<AtributoJsx, { type: 'mdxJsxExpressionAttribute' }>['data']>['estree']
>;
type Expresion = Extract<Programa['body'][number], { type: 'ExpressionStatement' }>['expression'];

/** Valor de una expresión que no necesita ejecutar nada: un literal, un negativo o una lista de ellos. */
function literal(expresion: Expresion): ValorDeAtributo {
  if (expresion.type === 'Literal') {
    const { value } = expresion;
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
      ? value
      : null;
  }
  if (expresion.type === 'TemplateLiteral') {
    return expresion.expressions.length === 0 ? (expresion.quasis[0]?.value.cooked ?? null) : null;
  }
  if (expresion.type === 'UnaryExpression' && expresion.operator === '-') {
    const valor = literal(expresion.argument);
    return typeof valor === 'number' ? -valor : null;
  }
  if (expresion.type === 'ArrayExpression') {
    const valores = expresion.elements.map((elemento) =>
      elemento !== null && elemento.type !== 'SpreadElement' ? literal(elemento) : null,
    );
    return valores.every((valor) => typeof valor === 'string' || typeof valor === 'number') ? valores : null;
  }
  return null;
}

function valorDe(atributo: Extract<AtributoJsx, { type: 'mdxJsxAttribute' }>): ValorDeAtributo {
  const { value } = atributo;
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value;
  const [sentencia] = value.data?.estree?.body ?? [];
  return sentencia?.type === 'ExpressionStatement' ? literal(sentencia.expression) : null;
}

/** Los atributos de un componente. `null` si alguno se calcula al ejecutarse y no se puede saber aquí. */
export function atributosDe(atributos: readonly AtributoJsx[]): Readonly<Record<string, ValorDeAtributo>> {
  return Object.fromEntries(
    atributos.map((atributo) =>
      atributo.type === 'mdxJsxAttribute' ? [atributo.name, valorDe(atributo)] : ['{…}', null],
    ),
  );
}

/** Lo que ve el lector en un titular: sin expresiones, sin llamadas a notas, con los espacios juntos. */
function textoVisible(frases: readonly Frase[]): string {
  const partes = (nodos: readonly Frase[]): string =>
    nodos
      .map((nodo) => {
        switch (nodo.type) {
          case 'text':
            return nodo.value;
          case 'inlineCode':
          case 'inlineMath':
            return nodo.value;
          case 'break':
            return ' ';
          case 'linkReference':
            return esNotaAlPie(nodo) ? '' : partes(nodo.children);
          case 'emphasis':
          case 'strong':
          case 'delete':
          case 'link':
          case 'mdxJsxTextElement':
            return partes(nodo.children);
          case 'footnoteReference':
          case 'html':
          case 'image':
          case 'imageReference':
          case 'mdxTextExpression':
            return '';
        }
      })
      .join('');
  return partes(frases).replace(/\s+/gu, ' ').trim();
}

function contiene(frases: readonly Frase[], cumple: (nodo: Frase) => boolean): boolean {
  return frases.some((nodo) => cumple(nodo) || ('children' in nodo && contiene(nodo.children, cumple)));
}

const lineaDe = (nodo: Nodo): number => nodo.position?.start.line ?? 0;

/** De quién son las direcciones que empiezan por cada clase de lo que va incrustado. */
const DE_QUIEN: Readonly<Record<string, string>> = {
  ejemplo: 'los ejemplos',
  medicion: 'las mediciones',
  prediccion: 'las predicciones',
  ejercicio: 'los ejercicios',
};

/** Dónde está algo: en la raíz del capítulo, dentro de un componente, de una cita o de una lista. */
type Lugar =
  | { readonly en: 'raiz' }
  | { readonly en: 'componente'; readonly nombre: string }
  | { readonly en: 'cita' | 'lista' };

const DESCRIPCION_DEL_LUGAR = {
  cita: 'una cita',
  lista: 'una lista',
} as const;

interface Pendiente {
  readonly titular: TitularMd;
  readonly preparado: ElementoHtml;
  readonly texto: string;
  readonly linea: number;
  readonly abreApartado: boolean;
}

interface AparicionPendiente extends Omit<Aparicion, 'seccion'> {
  /** Orden del apartado en el que está, entre los titulares del capítulo; `null` antes del primero. */
  readonly titular: number | null;
}

/**
 * Línea en la que el analizador deja de entender el MDX. Si el archivo acaba con un componente abierto,
 * el error no la trae aparte, y la única pista es la posición de la etiqueta en el mensaje: «(3:1-3:18)».
 */
function lineaDelError(error: unknown, motivo: string): number {
  if (typeof error === 'object' && error !== null && 'line' in error && typeof error.line === 'number') {
    return error.line;
  }
  return Number(/\((\d+):\d+/u.exec(motivo)?.[1] ?? 0);
}

export function leerCapitulo(id: IdCapitulo, fuente: string): CapituloLeido {
  let arbol: Raiz;
  try {
    arbol = analizador.parse(fuente);
  } catch (error) {
    const motivo = error instanceof Error ? error.message : String(error);
    const linea = lineaDelError(error, motivo);
    return {
      legible: false,
      titulares: [],
      secciones: [],
      apariciones: [],
      desarrollos: [],
      prosa: [],
      sinEnlazar: [],
      enlaces: [],
      defectos: [
        { linea, que: `El MDX no se puede leer: ${motivo}`, arreglo: 'Corrige la sintaxis en esa línea' },
      ],
    };
  }
  marcarLlamadasANotas(arbol);

  const notas = new NotasAlPie();
  const pendientes: Pendiente[] = [];
  const apariciones: AparicionPendiente[] = [];
  const defectos: DefectoDeTexto[] = [];
  let apartado: number | null = null;
  const desarrollos: Desarrollo[] = [];
  const prosa: TrozoDeProsa[] = [];
  const sinEnlazar: string[] = [];
  const enlaces: EnlaceACapitulo[] = [];
  /** Lo que va escrito del párrafo en curso, para saber si un enlace empieza la frase. */
  let parrafo = '';
  /** Los temas reclamados en el apartado en curso, que van sumando palabras hasta que se cierra. */
  let abiertos: { tema: string; palabras: number; linea: number }[] = [];
  const cerrarDesarrollos = (): void => {
    desarrollos.push(...abiertos);
    abiertos = [];
  };

  const visitarTitular = (nodo: TitularMd, lugar: Lugar): void => {
    const texto = textoVisible(nodo.children);
    const linea = lineaDe(nodo);
    const abreApartado = lugar.en === 'raiz' && (nodo.depth === 2 || nodo.depth === 3);
    pendientes.push({ titular: nodo, preparado: prepararTitular(nodo, notas), texto, linea, abreApartado });
    if (abreApartado) {
      apartado = pendientes.length - 1;
      cerrarDesarrollos();
    }
    if (nodo.depth === 1) {
      defectos.push({
        linea,
        que: 'El capítulo tiene un titular de nivel 1',
        arreglo: 'El título lo pone la página: empieza los apartados con ##',
      });
    } else if (lugar.en !== 'raiz') {
      const donde = lugar.en === 'componente' ? `<${lugar.nombre}>` : DESCRIPCION_DEL_LUGAR[lugar.en];
      defectos.push({
        linea,
        que: `El titular «${texto}» está dentro de ${donde} y no abre apartado`,
        arreglo: 'Sácalo fuera o escríbelo en negrita',
      });
    }
    if (contiene(nodo.children, (frase) => frase.type === 'inlineMath')) {
      defectos.push({
        linea,
        que: `El titular «${texto}» lleva una fórmula, y su dirección saldría ilegible`,
        arreglo: 'Saca la fórmula al texto del apartado',
      });
    }
    if (contiene(nodo.children, esNotaAlPie)) {
      defectos.push({
        linea,
        que: `El titular «${texto}» lleva una llamada a nota al pie`,
        arreglo: 'Quítala y explica lo que haga falta con <Nota> en el texto',
      });
    }
    if (!/[\p{L}\p{N}]/u.test(texto)) {
      defectos.push({
        linea,
        que: `El titular «${texto}» no tiene letras ni cifras y se queda sin dirección`,
        arreglo: 'Escríbelo con palabras',
      });
    }
  };

  /** `contando` es falso dentro de un titular: sus palabras no son prosa de ningún tema. */
  const visitar = (nodo: Nodo, lugar: Lugar, dentro: readonly string[], contando = true): void => {
    if (nodo.type === 'heading') visitarTitular(nodo, lugar);
    if (ABRE_PARRAFO.has(nodo.type)) parrafo = '';
    if (contando && (nodo.type === 'text' || nodo.type === 'inlineCode')) {
      const cuantas = nodo.value.match(PALABRA)?.length ?? 0;
      for (const abierto of abiertos) abierto.palabras += cuantas;
    }
    if (nodo.type === 'text' || nodo.type === 'inlineCode') parrafo += nodo.value;
    if (
      nodo.type === 'text' &&
      contando &&
      lugar.en !== 'cita' &&
      !dentro.some((uno) => NO_ES_PROSA.has(uno))
    ) {
      prosa.push({ texto: nodo.value, linea: lineaDe(nodo), tras: apariciones.length });
    }
    if (nodo.type === 'mdxFlowExpression' || nodo.type === 'mdxTextExpression') {
      const [, frases] = SIN_ENLAZAR.exec(nodo.value) ?? [];
      if (frases !== undefined) sinEnlazar.push(...frases.split(',').map((frase) => frase.trim()));
    }
    if ((nodo.type === 'mdxJsxFlowElement' || nodo.type === 'mdxJsxTextElement') && nodo.name !== null) {
      const { name: nombre } = nodo;
      const linea = lineaDe(nodo);
      const atributos = atributosDe(nodo.attributes);
      apariciones.push({ componente: nombre, atributos, titular: apartado, linea, dentro });
      const { tema } = atributos;
      if (nombre === 'C' && nodo.type === 'mdxJsxTextElement' && typeof atributos['id'] === 'string') {
        const texto = textoVisible(nodo.children);
        enlaces.push({
          capitulo: atributos['id'],
          texto,
          enMitadDeLaFrase: EN_MITAD_DE_LA_FRASE.test(parrafo),
          linea,
        });
      }
      if (nombre === 'Desarrolla' && typeof tema === 'string') abiertos.push({ tema, palabras: 0, linea });
      if (/^h[1-6]$/u.test(nombre)) {
        defectos.push({
          linea,
          que: `El titular está escrito como <${nombre}> y no tendrá dirección`,
          arreglo: 'Escríbelo con ##',
        });
      }
      for (const hijo of nodo.children) {
        visitar(hijo, { en: 'componente', nombre }, [...dentro, nombre], contando);
      }
      return;
    }
    if (nodo.type === 'linkReference' && esNotaAlPie(nodo)) notas.numero(nodo.identifier);
    if (!('children' in nodo)) return;
    const interior: Lugar =
      nodo.type === 'blockquote' ? { en: 'cita' } : nodo.type === 'list' ? { en: 'lista' } : lugar;
    for (const hijo of nodo.children) visitar(hijo, interior, dentro, contando && nodo.type !== 'heading');
  };
  for (const nodo of arbol.children) visitar(nodo, { en: 'raiz' }, []);
  cerrarDesarrollos();

  const ids = identificadores(pendientes.map((pendiente) => pendiente.preparado));
  const titulares = pendientes.map(({ titular, texto, linea }, indice): Titular => ({
    nivel: titular.depth,
    texto,
    id: ids[indice] ?? '',
    linea,
  }));
  // En la página, «ejemplo-…», «medicion-…», «prediccion-…» y «ejercicio-…» son de lo que va incrustado.
  for (const { id: ancla, texto, linea } of titulares) {
    if (esNombreDeApartado(ancla)) continue;
    const prefijo = ancla.slice(0, ancla.indexOf('-'));
    defectos.push({
      linea,
      que: `La dirección del titular «${texto}» sería «${ancla}», y las que empiezan por «${prefijo}-» son de ${DE_QUIEN[prefijo] ?? 'lo que va incrustado'}`,
      arreglo: 'Empieza el titular con otra palabra',
    });
  }
  const seccionDe = (indice: number | null): IdSeccion | null =>
    indice === null ? null : `${id}#${titulares[indice]?.id ?? ''}`;
  return {
    legible: true,
    titulares,
    secciones: pendientes.flatMap(({ titular, texto, abreApartado }, indice): Seccion[] =>
      abreApartado && (titular.depth === 2 || titular.depth === 3)
        ? [{ id: `${id}#${ids[indice] ?? ''}`, titulo: texto, nivel: titular.depth }]
        : [],
    ),
    apariciones: apariciones.map(({ titular, ...resto }) => ({ ...resto, seccion: seccionDe(titular) })),
    desarrollos,
    prosa,
    sinEnlazar,
    enlaces,
    defectos,
  };
}
