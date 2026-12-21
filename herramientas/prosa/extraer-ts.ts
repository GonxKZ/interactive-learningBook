/**
 * Lee el texto visible de los datos: los escritos en TypeScript (planes, términos, mitos, disecciones) y
 * las fichas de las obras, que son JSON por líneas. Se recorre el árbol sintáctico, no el texto, así que
 * una cadena solo cuenta si es el valor de un campo que la página muestra. Lo demás (identificadores,
 * rutas, código) no se mira.
 */
import type { Bloque, ClaseDeBloque, ComentarioDeRevision, Documento } from '#dominio/prosa/documento.ts';
import ts from 'typescript';
import { piezasDeMarcado, recortar } from './piezas.ts';

interface Campo {
  readonly clase: ClaseDeBloque;
  /** Si solo cuenta cuando es una lista de textos: `opciones` es también el nombre de las opciones de un compilador. */
  readonly soloListas?: boolean;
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
  ].map((nombre): [string, Campo] => [nombre, PROSA]),
]);

type Literal = ts.StringLiteral | ts.NoSubstitutionTemplateLiteral;

const esLiteral = (nodo: ts.Node): nodo is Literal =>
  ts.isStringLiteral(nodo) || ts.isNoSubstitutionTemplateLiteral(nodo);

/** Los textos de un valor: una cadena o una lista de cadenas, con o sin `as const` y `satisfies`. */
function literales(valor: ts.Expression, soloListas: boolean): Literal[] {
  if (ts.isAsExpression(valor) || ts.isSatisfiesExpression(valor) || ts.isParenthesizedExpression(valor)) {
    return literales(valor.expression, soloListas);
  }
  if (ts.isArrayLiteralExpression(valor)) return valor.elements.filter(esLiteral);
  return !soloListas && esLiteral(valor) ? [valor] : [];
}

function nombreDe(nombre: ts.PropertyName): string | null {
  return ts.isIdentifier(nombre) || ts.isStringLiteral(nombre) ? nombre.text : null;
}

/** Un comentario de línea o de bloque, con lo que dice dentro. */
const COMENTARIO = /\/\/([^\n]*)|\/\*([^]*?)\*\//gu;

/** Recorre un archivo ya analizado y guarda sus textos visibles, colocados en su sitio de la fuente. */
class LectorDeDatos {
  readonly bloques: Bloque[] = [];
  readonly comentarios: ComentarioDeRevision[] = [];
  private readonly fuente: string;

  constructor(fuente: string) {
    this.fuente = fuente;
  }

  /** `desde` es dónde empieza en la fuente lo que se analizó: distinto de cero si es solo una línea. */
  leer(nodo: ts.Node, desde: number): void {
    const campo = ts.isPropertyAssignment(nodo) ? CAMPOS.get(nombreDe(nodo.name) ?? '') : undefined;
    if (campo !== undefined && ts.isPropertyAssignment(nodo)) this.campo(nodo, campo, desde);
    ts.forEachChild(nodo, (hijo) => {
      this.leer(hijo, desde);
    });
  }

  private campo(nodo: ts.PropertyAssignment, campo: Campo, desde: number): void {
    this.comentariosDelante(nodo, desde);
    for (const literal of literales(nodo.initializer, campo.soloListas === true)) {
      if (literal.parent !== nodo) this.comentariosDelante(literal, desde);
      const inicio = desde + literal.getStart();
      const piezas = recortar(piezasDeMarcado(literal.text, this.fuente, inicio + 1));
      if (piezas.length > 0) {
        this.bloques.push({ clase: campo.clase, piezas, inicio, fin: desde + literal.getEnd() });
      }
    }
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
      this.comentarios.push({
        texto: encontrado[1] ?? encontrado[2] ?? '',
        inicio,
        fin: inicio + encontrado[0].length,
        alcance,
      });
    }
  }
}

export function extraerTs(fuente: string, ruta: string): Documento {
  const lector = new LectorDeDatos(fuente);
  lector.leer(ts.createSourceFile(ruta, fuente, ts.ScriptTarget.Latest, true), 0);
  return { bloques: lector.bloques, comentarios: lector.comentarios, nivelDePartida: 1 };
}

/** Un fallo de lectura con su sitio, escrito como los del analizador de MDX. */
class LineaIlegible extends Error {
  readonly place: { readonly offset: number };

  constructor(linea: number, offset: number) {
    super(`La línea ${String(linea)} no es JSON.`);
    this.place = { offset };
  }
}

/** Las fichas de `datos/textos/`: un objeto JSON en cada línea. */
export function extraerJsonl(fuente: string, ruta: string): Documento {
  const lector = new LectorDeDatos(fuente);
  let desde = 0;
  for (const [indice, linea] of fuente.split('\n').entries()) {
    if (linea.trim() !== '') {
      if (!esJson(linea)) throw new LineaIlegible(indice + 1, desde);
      // Entre paréntesis es una expresión de JavaScript; suelto, la llave abriría un bloque de código.
      lector.leer(ts.createSourceFile(ruta, `(${linea})`, ts.ScriptTarget.Latest, true), desde - 1);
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
