/** Las expresiones S. Un átomo es un texto en mayúsculas, y todo lo demás son pares. */

export interface Par {
  readonly car: Expresion;
  readonly cdr: Expresion;
}

export type Expresion = string | Par;

export const NIL = 'NIL';
export const VERDAD = 'T';

export const esAtomo = (e: Expresion): e is string => typeof e === 'string';
export const cons = (car: Expresion, cdr: Expresion): Par => ({ car, cdr });
export const lista = (...partes: readonly Expresion[]): Expresion =>
  partes.reduceRight<Expresion>((resto, parte) => cons(parte, resto), NIL);

/** Lo que hay en una lista, en orden. Lo que venga detrás del último punto no cuenta. */
export function elementos(e: Expresion): readonly Expresion[] {
  const partes: Expresion[] = [];
  for (let resto = e; !esAtomo(resto); resto = resto.cdr) partes.push(resto.car);
  return partes;
}

export function iguales(una: Expresion, otra: Expresion): boolean {
  if (esAtomo(una) || esAtomo(otra)) return una === otra;
  return iguales(una.car, otra.car) && iguales(una.cdr, otra.cdr);
}

export interface NoSeLee {
  readonly tipo: 'no-se-lee';
  readonly porque: string;
}

/** Más hondo que esto no hay ningún programa que se pueda leer en una página. */
const HONDO = 60;

/** Las letras, las cifras, los paréntesis, el punto, la comilla y el guion. Todo lo demás se quita. */
export const limpiar = (texto: string): string =>
  texto
    .toUpperCase()
    .replaceAll(/[^A-ZÑÁÉÍÓÚÜ0-9()'. -]/gu, ' ')
    .replaceAll(/\s+/gu, ' ')
    .trim();

/** Lee una expresión. `'A` es una manera corta de escribir `(QUOTE A)`. */
export function leer(texto: string): Expresion | NoSeLee {
  const fichas = limpiar(texto).match(/[()']|[^\s()']+/gu) ?? [];
  let lugar = 0;
  const fallos: NoSeLee[] = [];
  const falla = (porque: string): Expresion => {
    fallos.push({ tipo: 'no-se-lee', porque });
    return NIL;
  };

  const una = (nivel: number): Expresion => {
    const ficha = fichas[lugar];
    lugar += 1;
    if (nivel > HONDO) return falla('Hay demasiados paréntesis unos dentro de otros');
    if (ficha === undefined) return falla('Se acaba el texto y falta algo');
    if (ficha === ')') return falla('Hay un paréntesis que cierra y no cierra nada');
    if (ficha === '.') return falla('Hay un punto donde tenía que haber una expresión');
    if (ficha === "'") return lista('QUOTE', una(nivel + 1));
    return ficha === '(' ? resto(nivel + 1) : ficha;
  };
  const resto = (nivel: number): Expresion => {
    const partes: Expresion[] = [];
    let final: Expresion = NIL;
    while (fallos.length === 0 && fichas[lugar] !== ')') {
      if (fichas[lugar] === '.' && partes.length > 0) {
        lugar += 1;
        final = una(nivel);
        if (fichas[lugar] !== ')') falla('Detrás de un punto va una expresión, y luego se cierra');
        break;
      }
      partes.push(una(nivel));
    }
    lugar += 1;
    return partes.reduceRight<Expresion>((cola, parte) => cons(parte, cola), final);
  };

  const leida = una(0);
  if (fallos.length === 0 && lugar < fichas.length) falla('Sobra algo detrás de la expresión');
  return fallos[0] ?? leida;
}

export const seLee = (leida: Expresion | NoSeLee): leida is Expresion =>
  typeof leida === 'string' || !('porque' in leida);

/** La expresión en una línea, con la comilla donde se puede. */
export function escribir(e: Expresion): string {
  if (esAtomo(e)) return e;
  if (e.car === 'QUOTE' && !esAtomo(e.cdr) && e.cdr.cdr === NIL) return `'${escribir(e.cdr.car)}`;
  const partes: string[] = [];
  let resto: Expresion = e;
  while (!esAtomo(resto)) {
    // Una función sin parámetros se escribe con dos paréntesis juntos.
    partes.push(e.car === 'LAMBDA' && partes.length === 1 && resto.car === NIL ? '()' : escribir(resto.car));
    resto = resto.cdr;
  }
  return `(${partes.join(' ')}${resto === NIL ? '' : ` . ${resto}`})`;
}
