/**
 * Lee el texto visible de los datos: los escritos en TypeScript (planes, términos, mitos, disecciones), las
 * fichas de las obras, que son JSON por líneas, y los manifiestos de los ejemplos, que son JSON. Se recorre
 * el árbol sintáctico, no el texto, así que una cadena solo cuenta si es el valor de un campo que la página
 * muestra. Lo demás (identificadores, rutas, código) no se mira.
 *
 * Los laboratorios escriben sus frases con funciones, y ahí el nombre del campo no basta: en sus archivos de
 * textos cuenta toda cadena que parezca una frase o lleve un número.
 */
import type { Bloque, ClaseDeBloque, ComentarioDeRevision, Documento } from '#dominio/prosa/documento.ts';
import ts from 'typescript';
import { piezasDeMarcado, piezasDeRelato, recortar } from './piezas.ts';
import { piezasDePlantilla } from './plantillas.ts';

interface Campo {
  readonly clase: ClaseDeBloque;
  /** Si solo cuenta cuando es una lista de textos: `opciones` es también el nombre de las opciones de un compilador. */
  readonly soloListas?: boolean;
  /** Cómo se parten sus textos, si no van con el marcado de los datos. */
  readonly partir?: typeof piezasDeMarcado;
}

const PROSA: Campo = { clase: 'dato' };
const ROTULO: Campo = { clase: 'rotulo' };

/** Los campos de los contratos del dominio que se ven en la página. */
const CAMPOS: ReadonlyMap<string, Campo> = new Map([
  ['titulo', { clase: 'titulo' }],
  ['nombre', ROTULO],
  ['etiqueta', ROTULO],
  ['era', ROTULO],
  ['arco', ROTULO],
  ['pilar', ROTULO],
  ['opciones', { clase: 'rotulo', soloListas: true }],
  // El relato de una pieza se lee seguido, como un capítulo, y tiene sus propias marcas.
  ['parrafos', { clase: 'parrafo', partir: piezasDeRelato }],
  ...[
    'pregunta',
    'promesa',
    'compromiso',
    'resumen',
    'queEs',
    'porQue',
    'sinElla',
    'matiz',
    'detalle',
    'valor',
    'explicacion',
    'texto',
    'invitacion',
    'situacion',
    'razonamiento',
    'creencia',
    'verdad',
    'dondeSeRompe',
    'porQueConvence',
    'queHaPasado',
    'definicion',
    'aclaracion',
    'como',
    'noExiste',
    'frontera',
    'necesidad',
    'limites',
    'desarrollo',
    'seLee',
    'significa',
    'noSignifica',
    'problemaPrevio',
    'mecanismo',
    'queResolvio',
    'nuevoLimite',
    'descripcion',
    'porQueEsencial',
    'porQueImporta',
    'directa',
    'inversa',
    'nota',
    'comentario',
    'que',
    'seDistinguenPor',
    'queSignifica',
    'queGuarda',
    'narracion',
    'adelanto',
    // Lo que una lámina o un laboratorio deja fuera y lo que reproduce: se leen en «Qué deja fuera».
    'omite',
    'representa',
    // Lo que puede estropear una medición, en el manifiesto de un ejemplo.
    'amenazas',
    // Lo que se escribe aquí de una obra añadida. Su `title` va en el idioma de la obra.
    'edition',
    'why_essential',
    'web_ready_summary',
  ].map((nombre): [string, Campo] => [nombre, PROSA]),
]);

type Literal = ts.StringLiteral | ts.NoSubstitutionTemplateLiteral;

const esLiteral = (nodo: ts.Node): nodo is Literal =>
  ts.isStringLiteral(nodo) || ts.isNoSubstitutionTemplateLiteral(nodo);

/**
 * Los textos de un valor: una cadena o una lista de cadenas, con o sin `as const` y `satisfies`. Una plantilla con
 * huecos es un texto más, y de `cual ? 'uno' : 'otro'` se leen los dos.
 */
function textosDe(valor: ts.Expression, soloListas: boolean): (Literal | ts.TemplateExpression)[] {
  if (ts.isAsExpression(valor) || ts.isSatisfiesExpression(valor) || ts.isParenthesizedExpression(valor)) {
    return textosDe(valor.expression, soloListas);
  }
  if (ts.isConditionalExpression(valor)) {
    return [...textosDe(valor.whenTrue, soloListas), ...textosDe(valor.whenFalse, soloListas)];
  }
  if (ts.isArrayLiteralExpression(valor)) return valor.elements.flatMap((uno) => textosDe(uno, false));
  return !soloListas && (esLiteral(valor) || ts.isTemplateExpression(valor)) ? [valor] : [];
}

const literales = (valor: ts.Expression, soloListas: boolean): Literal[] =>
  textosDe(valor, soloListas).filter(esLiteral);

function nombreDe(nombre: ts.PropertyName): string | null {
  return ts.isIdentifier(nombre) || ts.isStringLiteral(nombre) ? nombre.text : null;
}

/** Lo que en un archivo de textos se lee: una frase o un número. Un identificador no tiene ni blancos ni cifras. */
const SE_LEE = /[\s\d]/u;

/** Un trozo de C guardado como texto para analizarlo: `int *p;`. Ninguna frase acaba así. */
const ES_CODIGO = /[;{}]\s*$/u;

/** Un comentario de línea o de bloque, con lo que dice dentro. */
const COMENTARIO = /\/\/([^\n]*)|\/\*([^]*?)\*\//gu;

/** Recorre un archivo ya analizado y guarda sus textos visibles, colocados en su sitio de la fuente. */
class LectorDeDatos {
  readonly bloques: Bloque[] = [];
  readonly comentarios: ComentarioDeRevision[] = [];
  private readonly fuente: string;
  private readonly todas: boolean;
  /** Las cadenas y los comentarios que ya se han leído como parte de un campo. */
  private readonly leidas = new Set<ts.Node>();
  private readonly comentados = new Set<number>();

  /** Con `todas` cuentan también las cadenas que no son de un campo conocido. */
  constructor(fuente: string, todas = false) {
    this.fuente = fuente;
    this.todas = todas;
  }

  /** `desde` es dónde empieza en la fuente lo que se analizó: distinto de cero si es solo una línea. */
  leer(nodo: ts.Node, desde: number): void {
    const campo = ts.isPropertyAssignment(nodo) ? CAMPOS.get(nombreDe(nodo.name) ?? '') : undefined;
    if (campo !== undefined && ts.isPropertyAssignment(nodo)) this.campo(nodo, campo, desde);
    else if (this.todas) this.suelta(nodo, desde);
    ts.forEachChild(nodo, (hijo) => {
      this.leer(hijo, desde);
    });
  }

  private campo(nodo: ts.PropertyAssignment, campo: Campo, desde: number): void {
    this.comentariosDelante(nodo, desde);
    const partir = campo.partir ?? piezasDeMarcado;
    for (const texto of textosDe(nodo.initializer, campo.soloListas === true)) {
      if (texto.parent !== nodo) this.comentariosDelante(texto, desde);
      this.leidas.add(texto);
      if (this.todas && esLiteral(texto) && ES_CODIGO.test(texto.text)) continue;
      const inicio = desde + texto.getStart();
      const piezas = recortar(
        esLiteral(texto)
          ? partir(texto.text, this.fuente, inicio + 1)
          : piezasDePlantilla(texto, this.fuente, desde, partir),
      );
      if (piezas.length > 0) {
        this.bloques.push({ clase: campo.clase, piezas, inicio, fin: desde + texto.getEnd() });
      }
    }
  }

  /** Una cadena o una plantilla de un archivo de textos, esté donde esté: en un `return`, en una lista… */
  private suelta(nodo: ts.Node, desde: number): void {
    if (ts.isPropertyAssignment(nodo) || ts.isReturnStatement(nodo)) this.comentariosDelante(nodo, desde);
    if (this.leidas.has(nodo)) return;
    const inicio = desde + nodo.getStart();
    const escritas = ts.isTemplateExpression(nodo)
      ? piezasDePlantilla(nodo, this.fuente, desde)
      : esLiteral(nodo)
        ? piezasDeMarcado(nodo.text, this.fuente, inicio + 1)
        : [];
    const piezas = recortar(escritas);
    if (!piezas.some(({ texto }) => SE_LEE.test(texto))) return;
    const ultima = piezas.at(-1);
    if (ultima?.clase === 'texto' && ES_CODIGO.test(ultima.texto)) return;
    this.comentariosDelante(nodo, desde);
    this.bloques.push({ clase: 'dato', piezas, inicio, fin: desde + nodo.getEnd() });
  }

  /**
   * Los comentarios escritos justo delante de un nodo, en su misma línea o en las anteriores. Entre el
   * final del nodo anterior y el principio de este solo hay blancos y comentarios.
   */
  private comentariosDelante(nodo: ts.Node, desde: number): void {
    const principio = desde + nodo.getFullStart();
    const alcance = { inicio: desde + nodo.getStart(), fin: desde + nodo.getEnd() };
    for (const encontrado of this.fuente.slice(principio, alcance.inicio).matchAll(COMENTARIO)) {
      const inicio = principio + encontrado.index;
      // Un campo y su primera cadena comparten el comentario: vale para el de fuera.
      if (this.comentados.has(inicio)) continue;
      this.comentados.add(inicio);
      this.comentarios.push({
        texto: encontrado[1] ?? encontrado[2] ?? '',
        inicio,
        fin: inicio + encontrado[0].length,
        alcance,
      });
    }
  }
}

function deTypeScript(fuente: string, ruta: string, todas: boolean): Documento {
  const lector = new LectorDeDatos(fuente, todas);
  lector.leer(ts.createSourceFile(ruta, fuente, ts.ScriptTarget.Latest, true), 0);
  return { bloques: lector.bloques, comentarios: lector.comentarios, nivelDePartida: 1 };
}

/** Los campos visibles de un archivo de datos. */
export const extraerTs = (fuente: string, ruta: string): Documento => deTypeScript(fuente, ruta, false);

/** Todas las frases de un archivo de textos de un laboratorio o de un instrumento. */
export const extraerTextos = (fuente: string, ruta: string): Documento => deTypeScript(fuente, ruta, true);

/** Un fallo de lectura con su sitio, escrito como los del analizador de MDX. */
class JsonIlegible extends Error {
  readonly place: { readonly offset: number };

  constructor(que: string, offset: number) {
    super(`${que} no es JSON.`);
    this.place = { offset };
  }
}

/** Entre paréntesis es una expresión de JavaScript; suelto, la llave abriría un bloque de código. */
const comoExpresion = (json: string, ruta: string): ts.SourceFile =>
  ts.createSourceFile(ruta, `(${json})`, ts.ScriptTarget.Latest, true);

/** El manifiesto de un ejemplo: un solo objeto JSON. */
export function extraerJson(fuente: string, ruta: string): Documento {
  if (!esJson(fuente)) throw new JsonIlegible('El archivo', 0);
  const lector = new LectorDeDatos(fuente);
  lector.leer(comoExpresion(fuente, ruta), -1);
  return { bloques: lector.bloques, comentarios: [], nivelDePartida: 1 };
}

/** Las fichas de `datos/textos/`: un objeto JSON en cada línea. */
export function extraerJsonl(fuente: string, ruta: string): Documento {
  const lector = new LectorDeDatos(fuente);
  let desde = 0;
  for (const [indice, linea] of fuente.split('\n').entries()) {
    if (linea.trim() !== '') {
      if (!esJson(linea)) throw new JsonIlegible(`La línea ${String(indice + 1)}`, desde);
      lector.leer(comoExpresion(linea, ruta), desde - 1);
    }
    desde += linea.length + 1;
  }
  return { bloques: lector.bloques, comentarios: [], nivelDePartida: 1 };
}

function esJson(linea: string): boolean {
  try {
    JSON.parse(linea);
    return true;
  } catch {
    return false;
  }
}

/** Las palabras que presenta un archivo de la ontología: el nombre y las variantes de cada término. */
export function terminosDe(fuente: string, ruta: string): string[] {
  const archivo = ts.createSourceFile(ruta, fuente, ts.ScriptTarget.Latest, true);
  const terminos: string[] = [];
  const visitar = (nodo: ts.Node): void => {
    if (ts.isObjectLiteralExpression(nodo)) {
      const campos = new Map(
        nodo.properties
          .filter(ts.isPropertyAssignment)
          .map((propiedad) => [nombreDe(propiedad.name), propiedad.initializer] as const),
      );
      const nombre = campos.get('nombre');
      const ingles = campos.get('ingles');
      const variantes = campos.get('variantes');
      if (campos.has('definicion') && nombre !== undefined) {
        terminos.push(
          ...[
            ...literales(nombre, false),
            ...(ingles === undefined ? [] : literales(ingles, false)),
            ...(variantes === undefined ? [] : literales(variantes, true)),
          ].map((literal) => literal.text.toLowerCase()),
        );
      }
    }
    ts.forEachChild(nodo, visitar);
  };
  visitar(archivo);
  return terminos;
}
