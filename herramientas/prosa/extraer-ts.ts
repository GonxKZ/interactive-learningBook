/**
 * Lee el texto visible de los datos escritos en TypeScript: planes, fichas, términos, mitos, disecciones.
 * Se recorre el árbol sintáctico, no el texto, así que una cadena solo cuenta si es el valor de un campo
 * que la página muestra. Lo demás (identificadores, rutas, código) no se mira.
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

/**
 * Los comentarios escritos justo delante de un nodo, en su misma línea o en las anteriores. Entre el
 * final del nodo anterior y el principio de este solo hay blancos y comentarios.
 */
function comentariosDelante(fuente: string, nodo: ts.Node): ComentarioDeRevision[] {
  const desde = nodo.getFullStart();
  const alcance = { inicio: nodo.getStart(), fin: nodo.getEnd() };
  return [...fuente.slice(desde, alcance.inicio).matchAll(COMENTARIO)].map((encontrado) => ({
    texto: encontrado[1] ?? encontrado[2] ?? '',
    inicio: desde + encontrado.index,
    fin: desde + encontrado.index + encontrado[0].length,
    alcance,
  }));
}

export function extraerTs(fuente: string, ruta: string): Documento {
  const archivo = ts.createSourceFile(ruta, fuente, ts.ScriptTarget.Latest, true);
  const bloques: Bloque[] = [];
  const comentarios: ComentarioDeRevision[] = [];
  const visitar = (nodo: ts.Node): void => {
    const campo = ts.isPropertyAssignment(nodo) ? CAMPOS.get(nombreDe(nodo.name) ?? '') : undefined;
    if (campo !== undefined && ts.isPropertyAssignment(nodo)) {
      comentarios.push(...comentariosDelante(fuente, nodo));
      for (const literal of literales(nodo.initializer, campo.soloListas === true)) {
        if (literal.parent !== nodo) comentarios.push(...comentariosDelante(fuente, literal));
        const piezas = recortar(piezasDeMarcado(literal.text, fuente, literal.getStart() + 1));
        if (piezas.length > 0) {
          bloques.push({ clase: campo.clase, piezas, inicio: literal.getStart(), fin: literal.getEnd() });
        }
      }
    }
    ts.forEachChild(nodo, visitar);
  };
  visitar(archivo);
  return { bloques, comentarios, nivelDePartida: 1 };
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
