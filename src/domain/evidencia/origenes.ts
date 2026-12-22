/**
 * De la información de depuración al trozo de código que nombra.
 *
 * Un compilador apunta de dónde sale cada instrucción con un punto: línea 11, columna 11. Ese punto cae en un
 * símbolo («+=»), pero lo que ha dado lugar a la instrucción es la expresión entera («s += v[i]»). Aquí se
 * busca esa expresión en el árbol sintáctico: la más pequeña que contiene el punto. Donde el punto cae en una
 * palabra que gobierna muchas líneas, como «for», el origen es solo esa palabra: la vuelta del bucle no sale
 * de todo lo que hay dentro.
 *
 * Los compiladores cuentan en bytes y el resto del libro, en posiciones de JavaScript. La conversión se hace
 * una vez, al entrar.
 */
import type { Tramo } from './evidencia.ts';

/** Un nodo del árbol sintáctico, en posiciones del código. El final no se incluye. */
export interface NodoDelCodigo {
  /** La clase de Clang: «BinaryOperator». */
  readonly clase: string;
  /** El símbolo que declara, con el nombre que lleva en el programa compilado; vacío si no declara ninguno. */
  readonly simbolo: string;
  /** Una función que solo se nombra, o una variable estática. `null` si no es ninguna de las dos cosas. */
  readonly nombra: 'funcion' | 'estatica' | null;
  /** Dónde está el nombre de lo que declara. */
  readonly lugar: number | null;
  /** `null` si no sale del código, como el operando que falta en un `for` sin condición. */
  readonly tramo: { readonly desde: number; readonly hasta: number } | null;
  readonly hijos: readonly NodoDelCodigo[];
}

/** Línea y columna desde 1. La columna, en bytes, y 0 si el compilador solo sabe la línea. */
export interface PuntoDeDepuracion {
  readonly linea: number;
  readonly columna: number;
}

/**
 * Qué hace la instrucción. Hace falta porque los compiladores sitúan varias expresiones en su primera letra:
 * en «v > 0 ? v : 0», leer «v» y elegir el resultado tienen el mismo punto.
 */
export type Operacion = 'llama' | 'destruye' | 'lee' | 'otra';

/** En C++, un destructor se llama «_ZN4CajaD1Ev». Nadie escribe la llamada: la pone el compilador. */
export const DESTRUCTOR = /\b_ZN\w+D[0-2]Ev\b/u;

/** Quién ha apuntado los puntos: cada compilador sitúa las expresiones a su manera. */
export type Compilador = 'gcc' | 'g++' | 'clang';

/** Nodos que gobiernan otras líneas: de ellos solo cuenta la palabra o la llave donde cae el punto. */
const GOBIERNAN: ReadonlySet<string> = new Set([
  'CompoundStmt',
  'IfStmt',
  'ForStmt',
  'WhileStmt',
  'DoStmt',
  'SwitchStmt',
  'CaseStmt',
  'DefaultStmt',
  'LabelStmt',
  'CXXForRangeStmt',
  'CXXTryStmt',
  'CXXCatchStmt',
  'LambdaExpr',
  'NamespaceDecl',
  'LinkageSpecDecl',
  'RecordDecl',
  'CXXRecordDecl',
  'ClassTemplateDecl',
  'FunctionTemplateDecl',
]);
const CON_CONDICION: ReadonlySet<string> = new Set(['IfStmt', 'WhileStmt', 'DoStmt', 'SwitchStmt']);
const LLAMADAS: ReadonlySet<string> = new Set(['CallExpr', 'CXXMemberCallExpr', 'CXXOperatorCallExpr']);
/** Los que g++ sitúa en su última pieza, además de lo que devuelve un «return» y de una variable con su valor. */
const POR_EL_FINAL: ReadonlySet<string> = new Set([
  'VarDecl',
  'CXXOperatorCallExpr',
  'CXXNewExpr',
  'CXXDeleteExpr',
  'CXXThrowExpr',
]);
/** Lo que ocupa sitio en el programa: una función o una variable, y no un tipo que se llame igual. */
const CON_SITIO = /(?:Var|Function|Method|Constructor|Destructor|Conversion)Decl$/u;
/** Los que Clang sitúa en su primera letra cuando no lee ni llama. */
const POR_EL_PRINCIPIO: ReadonlySet<string> = new Set([
  'ConditionalOperator',
  'BinaryConditionalOperator',
  'ImplicitCastExpr',
  'ArraySubscriptExpr',
]);
const SIMBOLOS = [
  ...['<<=', '>>=', '<=>', '...', '->*'],
  ...['->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '::', '.*'],
  ...['+=', '-=', '*=', '/=', '%=', '&=', '|=', '^='],
];
/** Un número con sus puntos, sus comillas y su exponente, o una palabra. */
const PALABRA = /\.?\d(?:[eEpP][+-]|[\p{L}\p{N}_.'])*|[\p{L}\p{N}_$]+/uy;
const CON_ARGUMENTOS = /^[ \t]*#[ \t]*define[ \t]+(\w+)\(/gmu;
const COMILLAS = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/uy;

const bytesDe = (letra: string): number => {
  const punto = letra.codePointAt(0) ?? 0;
  if (punto < 0x80) return 1;
  if (punto < 0x800) return 2;
  return punto < 0x10000 ? 3 : 4;
};

/** Para cada byte de un texto, la posición de JavaScript de la letra que empieza en él o que lo contiene. */
export function posicionesPorByte(texto: string): readonly number[] {
  const posiciones: number[] = [];
  let posicion = 0;
  for (const letra of texto) {
    for (let byte = bytesDe(letra); byte > 0; byte -= 1) posiciones.push(posicion);
    posicion += letra.length;
  }
  return [...posiciones, posicion];
}

const esFuncion = ({ clase, hijos }: NodoDelCodigo): boolean =>
  clase !== 'LambdaExpr' && clase.endsWith('Decl') && cuerpoDe(hijos) !== undefined;
const cuerpoDe = (hijos: readonly NodoDelCodigo[]): NodoDelCodigo | undefined =>
  hijos.findLast(({ clase }) => clase === 'CompoundStmt' || clase === 'CXXTryStmt');

function* recorrer(nodos: readonly NodoDelCodigo[]): Generator<NodoDelCodigo> {
  for (const nodo of nodos) {
    yield nodo;
    yield* recorrer(nodo.hijos);
  }
}

/** Dónde acaban los argumentos de una macro cuyo nombre acaba en `fin`; el mismo sitio si no los lleva. */
export function finDeLaMacro(codigo: string, fin: number): number {
  const abre = /\s*\(/uy;
  abre.lastIndex = fin;
  if (!abre.test(codigo)) return fin;
  let abiertos = 1;
  let lugar = abre.lastIndex;
  while (lugar < codigo.length) {
    COMILLAS.lastIndex = lugar;
    if (COMILLAS.test(codigo)) {
      lugar = COMILLAS.lastIndex;
      continue;
    }
    if (codigo[lugar] === '(') abiertos += 1;
    if (codigo[lugar] === ')') abiertos -= 1;
    lugar += 1;
    if (abiertos === 0) return lugar;
  }
  return fin;
}

export interface Origenes {
  /** El código del que sale una instrucción. `null` si el compilador no la atribuye a ninguno. */
  readonly delPunto: (punto: PuntoDeDepuracion, hace: Operacion) => Tramo | null;
  /** Dónde se declara una función o una variable global: de una función, solo la cabecera. */
  readonly delSimbolo: (simbolo: string) => Tramo | null;
  readonly delNodo: (nodo: NodoDelCodigo) => Tramo | null;
}

/**
 * Un constructor se compila varias veces, una por cada forma de usarlo, y los nombres solo se distinguen en una
 * cifra: «_ZN1PC1Ei» y «_ZN1PC2Ei». Contesta el nombre sin ella, o `null` si no es un constructor ni un destructor.
 */
function sinVersion(simbolo: string): string | null {
  const PIEZA = /\d+|[CD]\d/uy;
  let lugar = /^_ZN[KVRO]*/u.exec(simbolo)?.[0].length ?? 0;
  while (lugar > 0) {
    PIEZA.lastIndex = lugar;
    const pieza = PIEZA.exec(simbolo)?.[0];
    if (pieza === undefined) return null;
    if (/\D/u.test(pieza)) return `${simbolo.slice(0, lugar + 1)}*${simbolo.slice(lugar + 2)}`;
    // Delante de cada nombre va cuántas letras tiene.
    lugar += pieza.length + Number(pieza);
  }
  return null;
}

/** Prepara las búsquedas en un archivo. Sin árbol (`[]`), el origen es el símbolo donde cae el punto. */
export function origenesDe(
  codigo: string,
  arbol: readonly NodoDelCodigo[],
  compilador: Compilador = 'clang',
): Origenes {
  const comienzos = [0, ...[...codigo.matchAll(/\n/gu)].map(({ index }) => index + 1)];
  const textoDe = (linea: number): string =>
    codigo.slice(comienzos[linea - 1], (comienzos[linea] ?? codigo.length + 1) - 1);
  const nodos = [...recorrer(arbol)];
  const enElMapa = (posicion: number): readonly [linea: number, columna: number] => {
    const linea = comienzos.findLastIndex((comienzo) => comienzo <= posicion) + 1;
    return [linea, posicion - (comienzos[linea - 1] ?? 0) + 1];
  };
  const tramo = (desde: number, hasta: number): Tramo => {
    const [linea, columna] = enElMapa(desde);
    const [lineaFinal, columnaFinal] = enElMapa(hasta);
    return { linea, columna, lineaFinal, columnaFinal };
  };
  const recortado = (desde: number, hasta: number): Tramo =>
    tramo(desde, desde + codigo.slice(desde, hasta).trimEnd().length);

  const delNodo = (nodo: NodoDelCodigo): Tramo | null =>
    nodo.tramo === null ? null : tramo(nodo.tramo.desde, nodo.tramo.hasta);

  const simboloEn = (posicion: number): Tramo => {
    for (const patron of [PALABRA, COMILLAS]) {
      patron.lastIndex = posicion;
      if (patron.test(codigo)) return tramo(posicion, patron.lastIndex);
    }
    const compuesto = SIMBOLOS.find((simbolo) => codigo.startsWith(simbolo, posicion));
    return tramo(posicion, posicion + (compuesto?.length ?? 1));
  };

  const finDeLaCabecera = ({ tramo: suyo, hijos }: NodoDelCodigo): number =>
    suyo === null
      ? 0
      : suyo.desde + codigo.slice(suyo.desde, cuerpoDe(hijos)?.tramo?.desde ?? suyo.hasta).trimEnd().length;
  const cabecera = (nodo: NodoDelCodigo): Tramo | null => {
    if (nodo.tramo === null) return null;
    const { desde } = nodo.tramo;
    const hasta = finDeLaCabecera(nodo);
    // Las funciones que escribe el compilador, como un destructor, están en el nombre de su clase.
    return hasta > desde ? tramo(desde, hasta) : simboloEn(desde);
  };

  const devueltos = new Set(
    nodos.filter(({ clase }) => clase === 'ReturnStmt').flatMap(({ hijos }) => hijos),
  );
  const condiciones = new Set(
    nodos.map(({ clase, hijos }) => {
      if (clase === 'WhileStmt') return hijos.at(-2);
      if (clase === 'DoStmt') return hijos[1];
      return clase === 'ForStmt' ? hijos[2] : undefined;
    }),
  );
  const macros = new Set([...codigo.matchAll(CON_ARGUMENTOS)].map(([, nombre]) => nombre));
  /** Dónde acaba la pieza que empieza en esa posición. Una macro es una sola, con sus argumentos. */
  const finDeLaPieza = (posicion: number): number => {
    const { lineaFinal, columnaFinal } = simboloEn(posicion);
    const fin = (comienzos[lineaFinal - 1] ?? 0) + columnaFinal - 1;
    return macros.has(codigo.slice(posicion, fin)) ? finDeLaMacro(codigo, fin) : fin;
  };
  /** Lo que g++ sitúa por el final. La variable que esconde un «for» de rango no la ha escrito nadie. */
  const porElFinal = (nodo: NodoDelCodigo): boolean =>
    devueltos.has(nodo) || (POR_EL_FINAL.has(nodo.clase) && !nodo.simbolo.startsWith('__'));

  const deLaLinea = (linea: number): Tramo => {
    const funcion = nodos.find(
      (nodo) => esFuncion(nodo) && nodo.lugar !== null && enElMapa(nodo.lugar)[0] === linea,
    );
    const suya = funcion === undefined ? null : cabecera(funcion);
    if (suya !== null) return suya;
    const texto = textoDe(linea);
    const comienzo = comienzos[linea - 1] ?? 0;
    return recortado(comienzo + texto.length - texto.trimStart().length, comienzo + texto.length);
  };

  const delPunto = ({ linea, columna }: PuntoDeDepuracion, hace: Operacion): Tramo | null => {
    const comienzo = comienzos[linea - 1];
    if (comienzo === undefined) return null;
    if (columna === 0) return deLaLinea(linea);
    const enLaLinea = posicionesPorByte(textoDe(linea))[columna - 1];
    if (enLaLinea === undefined) return deLaLinea(linea);
    const posicion = comienzo + enLaLinea;
    const contiene = ({ tramo: suyo }: NodoDelCodigo): boolean =>
      suyo !== null && suyo.desde <= posicion && posicion < suyo.hasta;
    const largo = ({ tramo: suyo }: NodoDelCodigo): number => (suyo === null ? 0 : suyo.hasta - suyo.desde);
    const menor = (candidatos: readonly NodoDelCodigo[]): NodoDelCodigo | undefined =>
      candidatos.reduce<NodoDelCodigo | undefined>(
        (mejor, uno) => (mejor === undefined || largo(uno) < largo(mejor) ? uno : mejor),
        undefined,
      );
    const alrededor = nodos.filter(contiene);
    const elegido = menor(alrededor);
    if (elegido === undefined) return simboloEn(posicion);
    const mayor = (candidatos: readonly NodoDelCodigo[]): NodoDelCodigo | undefined =>
      candidatos.toSorted((uno, otro) => largo(otro) - largo(uno))[0];
    if (compilador === 'g++' && elegido.clase !== 'CompoundStmt') {
      // En «return a + b», g++ sitúa la suma en la «b», donde también está leer «b».
      const fin = finDeLaPieza(posicion);
      // Todo lo que un constructor hace antes de su primera llave está en la última pieza de su cabecera.
      const constructor = alrededor.find(
        (nodo) => nodo.clase === 'CXXConstructorDecl' && finDeLaCabecera(nodo) === fin,
      );
      if (constructor !== undefined) return cabecera(constructor);
      const entera = mayor(alrededor.filter((nodo) => nodo.tramo?.hasta === fin && porElFinal(nodo)));
      if (entera !== undefined) return delNodo(entera);
    }
    // Cuando GCC pierde el sitio de lo que se devuelve, da el del nombre de la función. Un constructor no devuelve
    // nada, y en su nombre está su entrada.
    const pierdeElSitio = compilador !== 'clang' && elegido.clase !== 'CXXConstructorDecl';
    if (pierdeElSitio && esFuncion(elegido) && elegido.lugar === posicion) return null;
    const empiezanAqui = alrededor.filter(({ tramo: suyo }) => suyo?.desde === posicion);
    const nombraUnaFuncion = (uno: NodoDelCodigo): boolean =>
      alrededor.some((nodo) => nodo.nombra === 'funcion' && largo(nodo) === largo(uno));
    // En «p->t->area(p)», una lectura busca a quién llamar, y lo demás prepara los argumentos o llama. En
    // «p->sig(1)->area(p)» empiezan dos. La llamada a un método no empieza aquí: Clang la sitúa en su nombre.
    // Con GCC, la lectura puede ser también la de un argumento, y los paréntesis de delante no cuentan.
    const empieza = ({ tramo: suyo }: NodoDelCodigo): boolean =>
      suyo?.desde === posicion ||
      (compilador !== 'clang' && suyo !== null && /^[\s(]+$/u.test(codigo.slice(suyo.desde, posicion)));
    const calculada = mayor(
      alrededor.filter(
        ({ clase, hijos: [llamado] }) =>
          LLAMADAS.has(clase) && llamado !== undefined && empieza(llamado) && !nombraUnaFuncion(llamado),
      ),
    );
    // Clang sitúa en su primera letra convertir el resultado de una cuenta, destruir sus temporales, una
    // condicional, «m[i][j]» y una llamada. Si empiezan varias en el mismo sitio y no se sabe de cuál es la
    // instrucción, cuenta la que contiene a las demás.
    const porElPrincipio = (nodo: NodoDelCodigo): boolean => {
      if (nodo.clase === 'ExprWithCleanups') return hace !== 'llama';
      if (nodo.clase === 'CXXOperatorCallExpr') return hace !== 'lee';
      return (
        hace === 'otra' &&
        (nodo === calculada || (POR_EL_PRINCIPIO.has(nodo.clase) && !nombraUnaFuncion(nodo)))
      );
    };
    // La vuelta de un «do» sin llaves está donde empieza lo que repite.
    const repetido = alrededor.find(
      ({ clase, hijos: [cuerpo] }) =>
        clase === 'DoStmt' && cuerpo?.clase !== 'CompoundStmt' && cuerpo?.tramo?.desde === posicion,
    );
    if (compilador === 'clang' && repetido !== undefined && hace === 'otra') return delNodo(repetido);
    // GCC sitúa la vuelta de un bucle donde empieza su condición.
    const decideLaVuelta = (nodo: NodoDelCodigo): boolean => hace === 'otra' && condiciones.has(nodo);
    const entera = mayor(empiezanAqui.filter(compilador === 'clang' ? porElPrincipio : decideLaVuelta));
    if (entera !== undefined) return delNodo(entera);
    if (calculada !== undefined)
      return delNodo(
        (hace === 'lee' && compilador === 'clang' ? calculada.hijos[0] : undefined) ?? calculada,
      );
    // Nombrar una función no cuesta ninguna instrucción: lo que las produce es llamarla.
    if (hace === 'llama' || hace === 'destruye' || nombraUnaFuncion(elegido)) {
      // Clang la sitúa en lo que se llama y g++, en el paréntesis: en cualquier sitio menos en un argumento.
      const llamada = menor(
        alrededor.filter(
          ({ clase, hijos: [llamado, ...argumentos] }) =>
            LLAMADAS.has(clase) && llamado !== undefined && (contiene(llamado) || !argumentos.some(contiene)),
        ),
      );
      if (llamada !== undefined) return delNodo(llamada);
    }
    const elemento = mayor(empiezanAqui.filter(({ clase }) => clase === 'ArraySubscriptExpr'));
    if (elemento !== undefined) return delNodo(elemento);
    // GCC sitúa la comparación de un «if» en el paréntesis que abre su condición.
    if (CON_CONDICION.has(elegido.clase) && codigo[posicion] === '(') {
      const cierra = finDeLaMacro(codigo, posicion);
      const condicion = elegido.hijos.findLast(
        ({ tramo: suyo }) => suyo !== null && suyo.desde > posicion && suyo.hasta < cierra,
      );
      if (condicion !== undefined) return delNodo(condicion);
    }
    if (GOBIERNAN.has(elegido.clase)) return simboloEn(posicion);
    return esFuncion(elegido) ? cabecera(elegido) : delNodo(elegido);
  };

  const delSimbolo = (simbolo: string): Tramo | null => {
    const declarado = (nombre: string): Tramo | null => {
      const funcion = nodos.find((nodo) => nodo.simbolo === nombre && esFuncion(nodo));
      if (funcion !== undefined) return cabecera(funcion);
      const globales = arbol.filter(({ clase, simbolo }) => simbolo === nombre && CON_SITIO.test(clase));
      // De varias declaraciones de una variable, la que le da su valor.
      const global = globales.find(({ hijos }) => hijos.length > 0) ?? globales.at(-1);
      return global === undefined ? null : delNodo(global);
    };
    // La que hay dentro de una función. Con dos del mismo nombre no se sabe cuál es.
    const estatica = (nombre: string): Tramo | null => {
      if (nombre === '') return null;
      const [una, otra] = nodos.filter((nodo) => nodo.nombra === 'estatica' && nodo.simbolo === nombre);
      return una === undefined || otra !== undefined ? null : delNodo(una);
    };
    // Clang llama «contar.veces» a la estática «veces» de «contar», y GCC, «veces.0». A un trozo que separa
    // de «suma», GCC lo llama «suma.part.0».
    const [base = '', ...resto] = simbolo.split('.');
    // Las etiquetas del compilador, como «.L2», no las ha escrito nadie.
    if (base === '') return null;
    const constructor = (): Tramo | null => {
      const buscado = sinVersion(base);
      const suyo =
        buscado === null
          ? undefined
          : nodos.find((nodo) => esFuncion(nodo) && sinVersion(nodo.simbolo) === buscado);
      return suyo === undefined ? null : cabecera(suyo);
    };
    return (
      declarado(simbolo) ?? estatica(resto.join('.')) ?? declarado(base) ?? estatica(base) ?? constructor()
    );
  };

  return { delPunto, delSimbolo, delNodo };
}
