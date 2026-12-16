/**
 * Impresor canónico del AST de L.
 *
 * Escribir un programa con `imprimirPrograma` y volver a analizarlo devuelve un árbol equivalente,
 * respetando la precedencia, la no asociatividad de comparaciones y la restricción sin estructuras
 * en `si` y `para`.
 */
import type {
  Bloque,
  CampoInicializado,
  Declaracion,
  Expresion,
  OperadorBinario,
  Parametro,
  Programa,
  Sentencia,
  SentenciaSi,
  TipoSintactico,
} from './ast.ts';

function precedenciaBinaria(op: OperadorBinario): number {
  switch (op) {
    case 'o':
      return 1;
    case 'y':
      return 2;
    case '==':
    case '!=':
      return 4;
    case '<':
    case '<=':
    case '>':
    case '>=':
      return 5;
    case '+':
    case '-':
    case '++':
      return 6;
    case '*':
    case '/':
    case '%':
      return 7;
  }
}

function esNoAsociativo(op: OperadorBinario): boolean {
  return op === '==' || op === '!=' || op === '<' || op === '<=' || op === '>' || op === '>=';
}

export function imprimirTipoSintactico(tipo: TipoSintactico): string {
  if (tipo.clase === 'nombre') return tipo.nombre;
  const params = tipo.parametros.map(imprimirTipoSintactico).join(', ');
  const ret = tipo.retorno !== null ? ` -> ${imprimirTipoSintactico(tipo.retorno)}` : '';
  return `fn(${params})${ret}`;
}

function imprimirParametros(parametros: readonly Parametro[]): string {
  return parametros.map((p) => `${p.nombre}: ${imprimirTipoSintactico(p.tipo)}`).join(', ');
}

function imprimirFirma(parametros: readonly Parametro[], retorno: TipoSintactico | null): string {
  const ret = retorno !== null ? ` -> ${imprimirTipoSintactico(retorno)}` : '';
  return `(${imprimirParametros(parametros)})${ret}`;
}

export function escaparTexto(valor: string): string {
  let salida = '"';
  for (let i = 0; i < valor.length;) {
    const codigo = valor.codePointAt(i);
    if (codigo === undefined) break;
    const paso = codigo > 0xffff ? 2 : 1;
    if (codigo === 0x22) salida += '\\"';
    else if (codigo === 0x5c) salida += '\\\\';
    else if (codigo === 0x0a) salida += '\\n';
    else if (codigo === 0x09) salida += '\\t';
    else if (codigo < 0x20 || codigo === 0x7f) salida += `\\u{${codigo.toString(16).toUpperCase()}}`;
    else salida += valor.slice(i, i + paso);
    i += paso;
  }
  return `${salida}"`;
}

export function imprimirRealLiteral(valor: number): string {
  if (!Number.isFinite(valor)) return '1.0e400';
  const texto = String(valor);
  const idxExp = texto.indexOf('e');
  if (idxExp !== -1) {
    const mantisa = texto.slice(0, idxExp);
    const exp = texto.slice(idxExp);
    return mantisa.includes('.') ? texto : `${mantisa}.0${exp}`;
  }
  return texto.includes('.') ? texto : `${texto}.0`;
}

function imprimirInicializadores(campos: readonly CampoInicializado[], sangria: string): string {
  if (campos.length === 0) return '{}';
  const partes = campos.map((c) => `${c.nombre}: ${imprimirExpr(c.valor, 0, false, true, sangria)}`);
  return `{ ${partes.join(', ')} }`;
}

function imprimirExpr(
  expr: Expresion,
  precPadre: number,
  enDerecha: boolean,
  permiteEstructuras: boolean,
  sangria: string,
): string {
  switch (expr.clase) {
    case 'entero':
      return expr.valor.toString();
    case 'real':
      return imprimirRealLiteral(expr.valor);
    case 'texto':
      return escaparTexto(expr.valor);
    case 'bool':
      return expr.valor ? 'cierto' : 'falso';
    case 'identificador':
      return expr.nombre;
    case 'unaria': {
      const prec = expr.operador === 'no' ? 3 : 8;
      // Si el operando de `no` es una comparación, los paréntesis hacen evidente el agrupamiento.
      const precHijo = expr.operador === 'no' ? (expr.operando.clase === 'binaria' ? 8 : 3) : 8;
      const op = expr.operador === 'no' ? 'no ' : '-';
      const texto = `${op}${imprimirExpr(expr.operando, precHijo, false, permiteEstructuras, sangria)}`;
      return prec < precPadre ? `(${texto})` : texto;
    }
    case 'binaria': {
      const prec = precedenciaBinaria(expr.operador);
      const necesitaParen =
        prec < precPadre || (prec === precPadre && (enDerecha || esNoAsociativo(expr.operador)));
      const permHijos = necesitaParen ? true : permiteEstructuras;
      const izq = imprimirExpr(expr.izquierdo, prec, false, permHijos, sangria);
      const der = imprimirExpr(expr.derecho, prec, true, permHijos, sangria);
      const texto = `${izq} ${expr.operador} ${der}`;
      return necesitaParen ? `(${texto})` : texto;
    }
    case 'llamada': {
      const fn = imprimirExpr(expr.funcion, 9, false, permiteEstructuras, sangria);
      const args = expr.argumentos.map((a) => imprimirExpr(a, 0, false, true, sangria)).join(', ');
      return `${fn}(${args})`;
    }
    case 'campo': {
      const obj = imprimirExpr(expr.objeto, 9, false, permiteEstructuras, sangria);
      return `${obj}.${expr.campo}`;
    }
    case 'literal-estructura': {
      const texto = `${expr.nombre} ${imprimirInicializadores(expr.campos, sangria)}`;
      return permiteEstructuras ? texto : `(${texto})`;
    }
    case 'con': {
      const base = imprimirExpr(expr.base, 9, false, true, sangria);
      const texto = `${base} con ${imprimirInicializadores(expr.campos, sangria)}`;
      return permiteEstructuras ? texto : `(${texto})`;
    }
    case 'funcion-anonima': {
      const texto = `fn${imprimirFirma(expr.parametros, expr.retorno)} ${imprimirBloque(expr.cuerpo, sangria)}`;
      return precPadre >= 9 ? `(${texto})` : texto;
    }
  }
}

export function imprimirExpresion(expr: Expresion): string {
  return imprimirExpr(expr, 0, false, true, '');
}

function imprimirSi(s: SentenciaSi, sangria: string): string {
  const cond = imprimirExpr(s.condicion, 0, false, false, sangria);
  const entonces = imprimirBloque(s.entonces, sangria);
  if (s.sino === null) return `si ${cond} ${entonces}`;
  if (s.sino.clase === 'si') return `si ${cond} ${entonces} sino ${imprimirSi(s.sino, sangria)}`;
  return `si ${cond} ${entonces} sino ${imprimirBloque(s.sino, sangria)}`;
}

function imprimirSentencia(s: Sentencia, sangria: string): string {
  switch (s.clase) {
    case 'ligadura': {
      const prefijo = s.mutable ? 'var' : 'sea';
      const tipo = s.tipo !== null ? `: ${imprimirTipoSintactico(s.tipo)}` : '';
      return `${prefijo} ${s.nombre}${tipo} = ${imprimirExpr(s.valor, 0, false, true, sangria)};`;
    }
    case 'asignacion':
      return `${s.nombre} = ${imprimirExpr(s.valor, 0, false, true, sangria)};`;
    case 'si':
      return imprimirSi(s, sangria);
    case 'para': {
      const desde = imprimirExpr(s.desde, 0, false, false, sangria);
      const hasta = imprimirExpr(s.hasta, 0, false, false, sangria);
      return `para ${s.variable} en ${desde}..${hasta} ${imprimirBloque(s.cuerpo, sangria)}`;
    }
    case 'devuelve':
      if (s.valor === null) return 'devuelve;';
      return `devuelve ${imprimirExpr(s.valor, 0, false, true, sangria)};`;
    case 'expresion':
      return `${imprimirExpr(s.expresion, 0, false, true, sangria)};`;
  }
}

function imprimirBloque(bloque: Bloque, sangria: string): string {
  if (bloque.sentencias.length === 0) return '{}';
  const interior = `${sangria}  `;
  const lineas = bloque.sentencias.map((s) => `${interior}${imprimirSentencia(s, interior)}`);
  return `{\n${lineas.join('\n')}\n${sangria}}`;
}

function imprimirDeclaracion(decl: Declaracion): string {
  switch (decl.clase) {
    case 'estructura': {
      if (decl.campos.length === 0) return `estructura ${decl.nombre} {}`;
      const campos = decl.campos.map((c) => `${c.nombre}: ${imprimirTipoSintactico(c.tipo)}`).join(', ');
      return `estructura ${decl.nombre} { ${campos} }`;
    }
    case 'funcion':
      return `fn ${decl.nombre}${imprimirFirma(decl.parametros, decl.retorno)} ${imprimirBloque(decl.cuerpo, '')}`;
    case 'regla':
      return `regla ${decl.nombre}${imprimirFirma(decl.parametros, decl.retorno)} ${imprimirBloque(decl.cuerpo, '')}`;
    case 'ligadura':
      return imprimirSentencia(decl, '');
  }
}

export function imprimirPrograma(programa: Programa): string {
  return programa.declaraciones.map(imprimirDeclaracion).join('\n');
}
