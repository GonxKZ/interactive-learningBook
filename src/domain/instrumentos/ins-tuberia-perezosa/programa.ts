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
  | { readonly op: 'filter' | 'map' | 'takeWhile'; readonly expresion: Expresion }
  | { readonly op: 'limit' | 'skip'; readonly cuantos: number }
  | { readonly op: 'distinct' }
  /** `yaLoEstan`, si le llegan ordenados y no tiene que hacer nada. */
  | { readonly op: 'sorted'; readonly yaLoEstan: boolean }
);

export type Final = { readonly texto: string } & (
  | { readonly op: 'toList' | 'findFirst' | 'forEach' | 'count' }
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
const LAS_QUE_HAY =
  'En medio puede ir filter, map, sorted, distinct, limit, skip o takeWhile, y al final, toList, findFirst, forEach, count o anyMatch.';

type DeQue = 'int' | 'String';
interface Leida {
  readonly fuente: Fuente;
  readonly tipo: DeQue;
  readonly ordenada: boolean;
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

function lista(texto: string, valores: readonly Valor[], ordenada: boolean): Leida {
  if (valores.length === 0) fallar('Pon algún elemento en la fuente.');
  if (valores.length > CABEN.elementos)
    fallar(`En la fuente caben ${CABEN.elementos} elementos, y hay ${valores.length}.`);
  const deTexto = valores.filter((valor) => typeof valor === 'string').length;
  if (deTexto > 0 && deTexto < valores.length)
    fallar('En la fuente tienen que ser todos números o todos textos.');
  return { fuente: { tipo: 'lista', texto, valores }, tipo: deTexto > 0 ? 'String' : 'int', ordenada };
}

function leerFuente(cinta: Cinta): Leida {
  const empieza: Ficha = cinta.mira() ?? fallar(SIN_FUENTE);
  const deStream = cinta.es('Stream') || cinta.es('IntStream');
  const deLista = cinta.sigue('List', '.', 'of', '(');
  if (deLista || (deStream && cinta.es('of', 2))) {
    if (!deLista) for (let van = 0; van < 4; van += 1) cinta.coge();
    const valores = leerValores(cinta);
    if (deLista && !cinta.sigue('.', 'stream', '(', ')')) fallar('A la lista le falta `.stream()`.');
    return lista(cinta.desde(empieza), valores, false);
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
    return { fuente: { tipo: 'iterate', texto, primero, expresion }, tipo: 'int', ordenada: false };
  }
  const cerrado = cinta.es('rangeClosed', 2);
  if (cinta.es('IntStream') && (cerrado || cinta.es('range', 2))) {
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
      true,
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
};

function conFuncion(cinta: Cinta, op: keyof typeof EJEMPLOS, tipo: DeQue): Expresion {
  const expresion = leerLambda(cinta, tipo, EJEMPLOS[op]);
  const quiereSiONo = op !== 'map';
  if (quiereSiONo !== (expresion.tipo === 'boolean'))
    fallar(
      `En \`${op}\` hace falta una ${quiereSiONo ? 'comparación' : 'cuenta'}, como \`${EJEMPLOS[op]}\`.`,
    );
  return expresion;
}

type SinTexto<Una> = Una extends unknown ? Omit<Una, 'texto'> : never;

function leerEtapa(
  cinta: Cinta,
  op: string,
  { tipo, ordenada }: Pick<Leida, 'tipo' | 'ordenada'>,
): SinTexto<Etapa> | null {
  switch (op) {
    case 'filter':
    case 'takeWhile':
    case 'map':
      return { op, expresion: conFuncion(cinta, op, tipo) };
    case 'limit':
    case 'skip': {
      const mal = `En \`${op}\` va un número, de cero en adelante.`;
      const cuantos = leerEntero(cinta, mal);
      return { op, cuantos: cuantos < 0 ? fallar(mal) : cuantos };
    }
    case 'distinct':
      return { op };
    case 'sorted':
      return { op, yaLoEstan: ordenada };
    default:
      return null;
  }
}

function leerFinal(cinta: Cinta, op: string, tipo: DeQue): SinTexto<Final> | null {
  switch (op) {
    case 'toList':
    case 'findFirst':
    case 'count':
      return { op };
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
  const leida = leerFuente(cinta);
  let { tipo, ordenada } = leida;
  const etapas: Etapa[] = [];
  for (;;) {
    const punto = cinta.mira();
    if (punto === undefined || cinta.es(';')) return fallar(SIN_FINAL);
    cinta.pide('.');
    const { valor: op } = cinta.coge();
    if (op === 'peek') fallar('No hace falta `peek`. Aquí se ve pasar a cada elemento.');
    // Convierte los `int` en objetos, y aquí da igual.
    if (op === 'boxed' && cinta.sigue('(', ')')) continue;
    const conocida =
      Object.hasOwn(EJEMPLOS, op) ||
      /^(?:limit|skip|distinct|sorted|toList|findFirst|count|forEach)$/u.test(op);
    if (!conocida) fallar(`Aquí no está \`${op}\`. ${LAS_QUE_HAY}`);
    cinta.pide('(');
    const etapa = leerEtapa(cinta, op, { tipo, ordenada });
    if (etapa !== null) {
      cinta.pide(')');
      etapas.push({ ...etapa, texto: cinta.desde(punto) });
      if (etapa.op === 'map') {
        tipo = etapa.expresion.tipo === 'String' ? 'String' : 'int';
        ordenada = false;
      }
      if (etapa.op === 'sorted') ordenada = true;
      continue;
    }
    const final = leerFinal(cinta, op, tipo) ?? fallar(`Aquí no está \`${op}\`. ${LAS_QUE_HAY}`);
    cinta.pide(')');
    const texto = cinta.desde(punto);
    cinta.sigue(';');
    if (cinta.mira() !== undefined)
      fallar(`Detrás de \`${texto}\` no va nada, porque ya no devuelve una tubería.`);
    if (etapas.length > CABEN.etapas)
      fallar(`En medio caben ${CABEN.etapas} operaciones, y hay ${etapas.length}.`);
    return { fuente: leida.fuente, etapas, final: { ...final, texto } };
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
    else if (etapa.op !== 'map' && etapa.op !== 'sorted') return null;
  }
  return cuantos;
}

export const siguienteDe = (fuente: Extract<Fuente, { tipo: 'iterate' }>, valor: Valor): Valor | null => {
  const da = evaluar(fuente.expresion, valor);
  return typeof da === 'boolean' ? null : da;
};
