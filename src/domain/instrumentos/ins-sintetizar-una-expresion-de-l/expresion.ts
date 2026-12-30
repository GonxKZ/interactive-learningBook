/** Expresiones de L con una sola variable, `x`, y todas las que se pueden escribir de la más corta a la más larga. */
import { CONDICIONES, analizar, interpretar } from '#dominio/lenguaje-l/index.ts';
import type { ReglaCargada } from '#dominio/lenguaje-l/index.ts';

export type Operador = '+' | '-' | '*';
export type Expresion =
  | { readonly hoja: 'x' | 1 | 2 }
  | { readonly operador: Operador; readonly izquierda: Expresion; readonly derecha: Expresion };

const HOJAS: readonly Expresion[] = [{ hoja: 'x' }, { hoja: 1 }, { hoja: 2 }];
const OPERADORES: readonly Operador[] = ['+', '-', '*'];
/** Con más hojas hay cientos de miles. */
const MAS_LARGA = 4;

export function calcular(expresion: Expresion, x: number): number {
  if ('hoja' in expresion) return expresion.hoja === 'x' ? x : expresion.hoja;
  const [a, b] = [calcular(expresion.izquierda, x), calcular(expresion.derecha, x)];
  switch (expresion.operador) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
  }
}

/** Como se escribiría a mano, sin los paréntesis que sobran. */
export function escribir(expresion: Expresion): string {
  if ('hoja' in expresion) return String(expresion.hoja);
  const { operador, izquierda, derecha } = expresion;
  const entre = (hija: Expresion, esDerecha: boolean): string => {
    const texto = escribir(hija);
    if ('hoja' in hija) return texto;
    const sobran =
      operador === '*' ? hija.operador === '*' : hija.operador === '*' || !esDerecha || operador === '+';
    return sobran ? texto : `(${texto})`;
  };
  return `${entre(izquierda, false)} ${operador} ${entre(derecha, true)}`;
}

function enumerar(): readonly Expresion[] {
  const niveles: Expresion[][] = [[], [...HOJAS]];
  for (let hojas = 2; hojas <= MAS_LARGA; hojas += 1) {
    const nivel: Expresion[] = [];
    for (let suyas = 1; suyas < hojas; suyas += 1)
      for (const izquierda of niveles[suyas] ?? [])
        for (const derecha of niveles[hojas - suyas] ?? [])
          for (const operador of OPERADORES) nivel.push({ operador, izquierda, derecha });
    niveles.push(nivel);
  }
  return niveles.flat();
}

/** Todas las expresiones, las que tienen menos hojas primero. */
export const CANDIDATAS: readonly Expresion[] = enumerar();

const reglas = new Map<string, ReglaCargada>();

/** Lo que da la expresión en el intérprete de L. */
export function enL(expresion: string, x: number): string {
  let regla = reglas.get(expresion);
  if (regla === undefined) {
    const { comprobado } = analizar(
      `regla prueba(p: Particula, dt: Num) -> Particula {\n    sea x = p.id;\n    escribe(texto(${expresion}));\n    devuelve p;\n}`,
    );
    regla = comprobado === null ? undefined : interpretar(comprobado, CONDICIONES).reglas[0];
    if (regla === undefined) throw new TypeError(`No es una expresión de L: ${expresion}`);
    reglas.set(expresion, regla);
  }
  const { salida, fallo } = regla.aplicar({ id: BigInt(x), x: 0, y: 0, vx: 0, vy: 0, edad: 0n }, 0);
  return fallo === null ? (salida.at(-1) ?? '') : fallo.clase;
}
