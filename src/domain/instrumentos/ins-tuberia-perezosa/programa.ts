/** Una tubería de Java, con su fuente, sus operaciones de en medio y la última. */
import { evaluar, leerLambda } from './expresion.ts';
import type { Expresion, Valor } from './expresion.ts';
import { Cinta, NoSeEntiende, fallar } from './fichas.ts';
import type { Ficha } from './fichas.ts';

export type Fuente = { readonly texto: string } & (
  | { readonly tipo: 'lista'; readonly valores: readonly Valor[] }
  | { readonly tipo: 'iterate'; readonly primero: number; readonly expresion: Expresion }
);

export type Etapa = { readonly texto: string } & (
  | { readonly op: 'filter' | 'map' | 'mapToObj' | 'takeWhile'; readonly expresion: Expresion }
  | { readonly op: 'limit' | 'skip'; readonly cuantos: number }
  | { readonly op: 'distinct' | 'boxed' }
  /** `yaLoEstan`, si le llegan ordenados y no tiene que hacer nada. */
  | { readonly op: 'sorted'; readonly yaLoEstan: boolean }
);

export type Final = { readonly texto: string } & (
  | { readonly op: 'toList' | 'forEach' | 'count' }
  /** Lo que da un `IntStream` no es un `Optional`, es un `OptionalInt`. */
  | { readonly op: 'findFirst'; readonly deInt: boolean }
  | { readonly op: 'anyMatch'; readonly expresion: Expresion }
);

export interface Tuberia {
  readonly fuente: Fuente;
  readonly etapas: readonly Etapa[];
  readonly final: Final;
}

export const CABEN = { elementos: 12, etapas: 5 } as const;

const SIN_FUENTE = 'Empieza por una fuente, como `Stream.of(3, 1, 2)`.';
const SIN_FINAL =
  'Falta la última operación, como `.toList()`. Sin ella solo se monta la tubería, y no se mueve nada.';
const lasQueHay = (deInt: boolean): string =>
  deInt
    ? 'En medio puede ir filter, map, mapToObj, boxed, sorted, distinct, limit, skip o takeWhile, y al final, findFirst, forEach, count o anyMatch.'
    : 'En medio puede ir filter, map, sorted, distinct, limit, skip o takeWhile, y al final, toList, findFirst, forEach, count o anyMatch.';

type DeQue = 'int' | 'String';
/** Lo que se sabe de los elementos en un punto de la tubería. */
interface Lleva {
  readonly tipo: DeQue;
  readonly ordenada: boolean;
  /** Si es un `IntStream`, que lleva números sueltos. Un `Stream` lleva objetos, y sus operaciones no son las mismas. */
  readonly deInt: boolean;
}
interface Leida extends Lleva {
  readonly fuente: Fuente;
}

/* — La fuente ———————————————————————————————————————————————————————————— */

function leerEntero(cinta: Cinta, enLugarDe: string): number {
  const signo = cinta.sigue('-') ? -1 : 1;
  if (cinta.mira()?.clase !== 'numero') fallar(enLugarDe);
  return (signo * Number(cinta.coge().valor)) | 0;
}

function leerValores(cinta: Cinta): readonly Valor[] {
  const valores: Valor[] = [];
  while (!cinta.sigue(')')) {
    if (valores.length > 0) cinta.pide(',');
    valores.push(
      cinta.mira()?.clase === 'texto'
        ? cinta.coge().valor
        : leerEntero(
            cinta,
            cinta.mira() === undefined
              ? 'Falta un paréntesis que cierre.'
              : 'En la fuente van números o textos entre comillas.',
          ),
    );
  }
  return valores;
}

function lista(
  texto: string,
  valores: readonly Valor[],
  { ordenada, deInt }: Pick<Lleva, 'ordenada' | 'deInt'>,
): Leida {
  if (valores.length === 0) fallar('Pon algún elemento en la fuente.');
  if (valores.length > CABEN.elementos)
    fallar(`En la fuente caben ${CABEN.elementos} elementos, y hay ${valores.length}.`);
  const deTexto = valores.filter((valor) => typeof valor === 'string').length;
  if (deTexto > 0 && deInt) fallar('En un `IntStream` solo van números.');
  if (deTexto > 0 && deTexto < valores.length)
    fallar('En la fuente tienen que ser todos números o todos textos.');
  return {
    fuente: { tipo: 'lista', texto, valores },
    tipo: deTexto > 0 ? 'String' : 'int',
    ordenada,
    deInt,
  };
}

function leerFuente(cinta: Cinta): Leida {
  const empieza: Ficha = cinta.mira() ?? fallar(SIN_FUENTE);
  const deInt = cinta.es('IntStream');
  const deStream = deInt || cinta.es('Stream');
  const deLista = cinta.sigue('List', '.', 'of', '(');
  if (deLista || (deStream && cinta.es('of', 2))) {
    if (!deLista) for (let van = 0; van < 4; van += 1) cinta.coge();
    const valores = leerValores(cinta);
    if (deLista && !cinta.sigue('.', 'stream', '(', ')')) fallar('A la lista le falta `.stream()`.');
    return lista(cinta.desde(empieza), valores, { ordenada: false, deInt });
  }
  if (deStream && cinta.es('iterate', 2)) {
    for (let van = 0; van < 3; van += 1) cinta.coge();
    cinta.pide('(');
    const primero = leerEntero(
      cinta,
      'En `iterate` va primero un número y después cómo se saca el siguiente.',
    );
    cinta.pide(',');
    const expresion = leerLambda(cinta, 'int', 'n -> n + 1');
    if (expresion.tipo !== 'int') fallar('En `iterate`, la función tiene que dar el número siguiente.');
    cinta.pide(')');
    const texto = cinta.desde(empieza);
    return { fuente: { tipo: 'iterate', texto, primero, expresion }, tipo: 'int', ordenada: false, deInt };
  }
  const cerrado = cinta.es('rangeClosed', 2);
  if (deInt && (cerrado || cinta.es('range', 2))) {
    for (let van = 0; van < 3; van += 1) cinta.coge();
    cinta.pide('(');
    const desde = leerEntero(cinta, 'En un intervalo van dos números.');
    cinta.pide(',');
    const hasta = leerEntero(cinta, 'En un intervalo van dos números.') + (cerrado ? 1 : 0);
    cinta.pide(')');
    const cuantos = Math.min(Math.max(0, hasta - desde), CABEN.elementos + 1);
    return lista(
      cinta.desde(empieza),
      Array.from({ length: cuantos }, (_, lugar) => desde + lugar),
      { ordenada: true, deInt },
    );
  }
  return fallar(SIN_FUENTE);
}

/* — Las operaciones ———————————————————————————————————————————————————————— */

const EJEMPLOS = {
  filter: 'n -> n > 2',
  takeWhile: 'n -> n > 2',
  anyMatch: 'n -> n > 2',
  map: 'n -> n * 10',
  mapToObj: 'n -> "a" + n',
};
const CONOCIDAS: ReadonlySet<string> = new Set([
  ...Object.keys(EJEMPLOS),
  ...['boxed', 'limit', 'skip', 'distinct', 'sorted', 'toList', 'findFirst', 'count', 'forEach'],
]);

/** Lo que tiene una de las dos clases de tubería y la otra no. */
function noEstaEn(op: string, deInt: boolean): string | null {
  if (deInt) return op === 'toList' ? 'Un `IntStream` no tiene `toList`. Pon `.boxed()` delante.' : null;
  if (op === 'boxed') return 'Un `Stream` no tiene `boxed`. Sus elementos ya son objetos.';
  return op === 'mapToObj' ? 'Un `Stream` no tiene `mapToObj`. Aquí vale `map`.' : null;
}

function conFuncion(cinta: Cinta, op: keyof typeof EJEMPLOS, tipo: DeQue): Expresion {
  const expresion = leerLambda(cinta, tipo, EJEMPLOS[op]);
  const quiereSiONo = op !== 'map' && op !== 'mapToObj';
  if (quiereSiONo !== (expresion.tipo === 'boolean'))
    fallar(
      `En \`${op}\` hace falta una ${quiereSiONo ? 'comparación' : 'cuenta'}, como \`${EJEMPLOS[op]}\`.`,
    );
  return expresion;
}

type SinTexto<Una> = Una extends unknown ? Omit<Una, 'texto'> : never;

function leerEtapa(cinta: Cinta, op: string, { tipo, ordenada, deInt }: Lleva): SinTexto<Etapa> | null {
  switch (op) {
    case 'filter':
    case 'takeWhile':
    case 'map':
    case 'mapToObj': {
      const expresion = conFuncion(cinta, op, tipo);
      if (op === 'map' && deInt && expresion.tipo === 'String')
        fallar('En un `IntStream`, `map` tiene que dar otro número. Para que dé un texto está `mapToObj`.');
      return { op, expresion };
    }
    case 'limit':
    case 'skip': {
      const mal = `En \`${op}\` va un número, de cero en adelante.`;
      const cuantos = leerEntero(cinta, mal);
      return { op, cuantos: cuantos < 0 ? fallar(mal) : cuantos };
    }
    case 'distinct':
    case 'boxed':
      return { op };
    case 'sorted':
      return { op, yaLoEstan: ordenada };
    default:
      return null;
  }
}

/** Lo que se sabe de los elementos detrás de una operación. */
function detrasDe(etapa: SinTexto<Etapa>, lleva: Lleva): Lleva {
  switch (etapa.op) {
    case 'map':
    case 'mapToObj':
      return {
        tipo: etapa.expresion.tipo === 'String' ? 'String' : 'int',
        ordenada: false,
        deInt: lleva.deInt && etapa.op === 'map',
      };
    case 'boxed':
      return { ...lleva, deInt: false };
    case 'sorted':
      return { ...lleva, ordenada: true };
    // El de un `IntStream` los mete en objetos y los vuelve a sacar, y por el camino se olvida de que iban en orden.
    case 'distinct':
      return { ...lleva, ordenada: lleva.ordenada && !lleva.deInt };
    case 'filter':
    case 'takeWhile':
    case 'limit':
    case 'skip':
      return lleva;
  }
}

function leerFinal(cinta: Cinta, op: string, { tipo, deInt }: Lleva): SinTexto<Final> | null {
  switch (op) {
    case 'toList':
    case 'count':
      return { op };
    case 'findFirst':
      return { op, deInt };
    case 'anyMatch':
      return { op, expresion: conFuncion(cinta, op, tipo) };
    case 'forEach': {
      if (cinta.sigue('System', '.', 'out', '::', 'println')) return { op };
      const nombre = cinta.mira()?.valor ?? '';
      const escribe = [nombre, '->', 'System', '.', 'out', '.', 'println', '(', nombre, ')'];
      return cinta.sigue(...escribe) ? { op } : fallar('En `forEach` va `System.out::println`.');
    }
    default:
      return null;
  }
}

function leerTodo(cinta: Cinta): Tuberia {
  const { fuente, ...deLaFuente } = leerFuente(cinta);
  let lleva: Lleva = deLaFuente;
  const etapas: Etapa[] = [];
  for (;;) {
    const punto = cinta.mira();
    if (punto === undefined || cinta.es(';')) return fallar(SIN_FINAL);
    cinta.pide('.');
    const { valor: op } = cinta.coge();
    if (op === 'peek') fallar('No hace falta `peek`. Aquí se ve pasar a cada elemento.');
    const desconocida = `Aquí no está \`${op}\`. ${lasQueHay(lleva.deInt)}`;
    if (!CONOCIDAS.has(op)) fallar(desconocida);
    const pega = noEstaEn(op, lleva.deInt);
    if (pega !== null) fallar(pega);
    cinta.pide('(');
    const etapa = leerEtapa(cinta, op, lleva);
    if (etapa !== null) {
      cinta.pide(')');
      etapas.push({ ...etapa, texto: cinta.desde(punto) });
      lleva = detrasDe(etapa, lleva);
      continue;
    }
    const final = leerFinal(cinta, op, lleva) ?? fallar(desconocida);
    cinta.pide(')');
    const texto = cinta.desde(punto);
    cinta.sigue(';');
    if (cinta.mira() !== undefined)
      fallar(`Detrás de \`${texto}\` no va nada, porque ya no devuelve una tubería.`);
    if (etapas.length > CABEN.etapas)
      fallar(`En medio caben ${CABEN.etapas} operaciones, y hay ${etapas.length}.`);
    return { fuente, etapas, final: { ...final, texto } };
  }
}

/** La tubería, o la frase que dice qué no se entiende. */
export function leer(texto: string): Tuberia | { readonly error: string } {
  try {
    return leerTodo(new Cinta(texto));
  } catch (fallo) {
    if (fallo instanceof NoSeEntiende) return { error: fallo.message };
    throw fallo;
  }
}

/** Cuántos van a salir, si se sabe sin mirarlos: `count` no recorre nada en ese caso. */
export function sabeCuantos({ fuente, etapas }: Tuberia): number | null {
  if (fuente.tipo !== 'lista') return null;
  let cuantos = fuente.valores.length;
  for (const etapa of etapas) {
    if (etapa.op === 'limit') cuantos = Math.min(cuantos, etapa.cuantos);
    else if (etapa.op === 'skip') cuantos = Math.max(0, cuantos - etapa.cuantos);
    else if (etapa.op === 'filter' || etapa.op === 'takeWhile' || etapa.op === 'distinct') return null;
  }
  return cuantos;
}

export const siguienteDe = (fuente: Extract<Fuente, { tipo: 'iterate' }>, valor: Valor): Valor | null => {
  const da = evaluar(fuente.expresion, valor);
  return typeof da === 'boolean' ? null : da;
};
