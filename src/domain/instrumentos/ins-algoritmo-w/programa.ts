/** El ML del capítulo, el mismo que lee `ml.py`: funciones, llamadas, `let`, parejas, enteros, booleanos y cajas. */
import { literal } from '#dominio/texto/marcado.ts';

interface ConNumero {
  /** El sitio en el que está al leer de izquierda a derecha. Es su nombre dentro del árbol. */
  readonly numero: number;
}

export type Nodo =
  | ({ readonly clase: 'constante'; readonly valor: number | boolean } & ConNumero)
  | ({ readonly clase: 'nombre'; readonly cual: string } & ConNumero)
  | ({ readonly clase: 'funcion'; readonly parametro: string; readonly cuerpo: Nodo } & ConNumero)
  | ({ readonly clase: 'llamada'; readonly funcion: Nodo; readonly dato: Nodo } & ConNumero)
  | ({
      readonly clase: 'let';
      readonly nombre: string;
      readonly valor: Nodo;
      readonly cuerpo: Nodo;
    } & ConNumero)
  | ({ readonly clase: 'pareja'; readonly uno: Nodo; readonly otro: Nodo } & ConNumero);

export type Lectura =
  { readonly bien: true; readonly arbol: Nodo } | { readonly bien: false; readonly motivo: string };

/** Con más piezas, un tipo puede llegar a tener miles de letras aunque el programa quepa en una línea. */
export const PIEZAS_COMO_MUCHO = 24;
const LARGO_COMO_MUCHO = 160;

const FICHA = /=>|:=|[A-Za-z_]\w*|\d+|[()=,+!]/y;
const RESERVADAS: ReadonlySet<string> = new Set(['fn', 'let', 'in', 'true', 'false']);
const ES_NOMBRE = /^[A-Za-z_]\w*$/;

type Signo = '+' | ':=';

class NoSeEntiende extends Error {}

function enFichas(texto: string): readonly string[] {
  const fichas: string[] = [];
  let sitio = 0;
  while (sitio < texto.length) {
    if (/\s/.test(texto.charAt(sitio))) {
      sitio += 1;
      continue;
    }
    FICHA.lastIndex = sitio;
    const ficha = FICHA.exec(texto)?.[0];
    if (ficha === undefined) throw new NoSeEntiende(`Aquí no se usa «${literal(texto.charAt(sitio))}».`);
    fichas.push(ficha);
    sitio += ficha.length;
  }
  return fichas;
}

class Lector {
  #sitio = 0;
  #piezas = 0;
  readonly #fichas: readonly string[];

  constructor(fichas: readonly string[]) {
    this.#fichas = fichas;
  }

  get #ficha(): string | undefined {
    return this.#fichas[this.#sitio];
  }

  #numero(): number {
    this.#piezas += 1;
    if (this.#piezas > PIEZAS_COMO_MUCHO)
      throw new NoSeEntiende(
        `Es demasiado largo para seguirlo paso a paso. Caben ${PIEZAS_COMO_MUCHO} piezas.`,
      );
    return this.#piezas;
  }

  #toma(esperada: string): void {
    if (this.#ficha !== esperada)
      throw new NoSeEntiende(
        this.#ficha === undefined
          ? `Se acaba y falta «${esperada}».`
          : `Aquí va «${esperada}» y hay «${this.#ficha}».`,
      );
    this.#sitio += 1;
  }

  #nombre(): string {
    const ficha = this.#ficha;
    if (ficha === undefined || !ES_NOMBRE.test(ficha) || RESERVADAS.has(ficha))
      throw new NoSeEntiende(`Aquí va un nombre${ficha === undefined ? '' : ` y hay «${ficha}»`}.`);
    this.#sitio += 1;
    return ficha;
  }

  programa(): Nodo {
    const arbol = this.#expresion();
    if (this.#ficha !== undefined) throw new NoSeEntiende(`Sobra desde «${this.#ficha}».`);
    return arbol;
  }

  #expresion(): Nodo {
    if (this.#ficha === 'fn') {
      const numero = this.#numero();
      this.#sitio += 1;
      const parametro = this.#nombre();
      this.#toma('=>');
      return { clase: 'funcion', numero, parametro, cuerpo: this.#expresion() };
    }
    if (this.#ficha === 'let') {
      const numero = this.#numero();
      this.#sitio += 1;
      const nombre = this.#nombre();
      this.#toma('=');
      const valor = this.#expresion();
      this.#toma('in');
      return { clase: 'let', numero, nombre, valor, cuerpo: this.#expresion() };
    }
    return this.#operacion();
  }

  /** `a + b` es una llamada como las demás, `((+ a) b)`. En `r := !r + 1` se suma antes de guardar. */
  #operacion(signo: Signo = ':='): Nodo {
    const lado = (): Nodo => (signo === ':=' ? this.#operacion('+') : this.#llamadas());
    let izquierda = lado();
    while (this.#ficha === signo) {
      this.#sitio += 1;
      const operador: Nodo = { clase: 'nombre', numero: this.#numero(), cual: signo };
      const conUno: Nodo = { clase: 'llamada', numero: this.#numero(), funcion: operador, dato: izquierda };
      izquierda = { clase: 'llamada', numero: this.#numero(), funcion: conUno, dato: lado() };
    }
    return izquierda;
  }

  #empiezaPieza(): boolean {
    const ficha = this.#ficha;
    if (ficha === undefined) return false;
    return ficha === '(' || ficha === '!' || (/^\w/.test(ficha) && !['in', 'fn', 'let'].includes(ficha));
  }

  #llamadas(): Nodo {
    let funcion = this.#pieza();
    while (this.#empiezaPieza())
      funcion = { clase: 'llamada', numero: this.#numero(), funcion, dato: this.#pieza() };
    return funcion;
  }

  #pieza(): Nodo {
    const ficha = this.#ficha;
    if (ficha === undefined) throw new NoSeEntiende('Se acaba antes de tiempo.');
    if (ficha === '(') {
      this.#sitio += 1;
      const uno = this.#expresion();
      if (this.#ficha !== ',') {
        this.#toma(')');
        return uno;
      }
      this.#sitio += 1;
      const otro = this.#expresion();
      this.#toma(')');
      return { clase: 'pareja', numero: this.#numero(), uno, otro };
    }
    if (ficha === '!') {
      this.#sitio += 1;
      const mira: Nodo = { clase: 'nombre', numero: this.#numero(), cual: '!' };
      return { clase: 'llamada', numero: this.#numero(), funcion: mira, dato: this.#pieza() };
    }
    if (/^\d+$/.test(ficha)) {
      this.#sitio += 1;
      return { clase: 'constante', numero: this.#numero(), valor: Number(ficha) };
    }
    if (ficha === 'true' || ficha === 'false') {
      this.#sitio += 1;
      return { clase: 'constante', numero: this.#numero(), valor: ficha === 'true' };
    }
    return { clase: 'nombre', cual: this.#nombre(), numero: this.#numero() };
  }
}

/** Los nombres que ya están puestos. */
export const DE_FABRICA = ['+', 'ref', '!', ':='] as const;

function sinDueño(nodo: Nodo, puestos: readonly string[]): string | null {
  switch (nodo.clase) {
    case 'constante':
      return null;
    case 'nombre':
      return puestos.includes(nodo.cual) ? null : nodo.cual;
    case 'funcion':
      return sinDueño(nodo.cuerpo, [...puestos, nodo.parametro]);
    case 'llamada':
      return sinDueño(nodo.funcion, puestos) ?? sinDueño(nodo.dato, puestos);
    case 'let':
      return sinDueño(nodo.valor, puestos) ?? sinDueño(nodo.cuerpo, [...puestos, nodo.nombre]);
    case 'pareja':
      return sinDueño(nodo.uno, puestos) ?? sinDueño(nodo.otro, puestos);
  }
}

export function leer(texto: string): Lectura {
  if (texto.trim() === '') return { bien: false, motivo: 'No hay nada escrito.' };
  if (texto.length > LARGO_COMO_MUCHO)
    return { bien: false, motivo: `Es demasiado largo. Caben ${LARGO_COMO_MUCHO} letras.` };
  try {
    const arbol = new Lector(enFichas(texto)).programa();
    const suelto = sinDueño(arbol, DE_FABRICA);
    return suelto === null
      ? { bien: true, arbol }
      : { bien: false, motivo: `Nadie ha dicho qué es \`${suelto}\`.` };
  } catch (error) {
    if (error instanceof NoSeEntiende) return { bien: false, motivo: error.message };
    throw error;
  }
}

/** Lo que se hace con el texto de cada trozo antes de ponerlo en el de fuera. */
type Envoltura = (nodo: Nodo, texto: string) => string;
const talCual: Envoltura = (_, texto) => texto;

const suelto = (nodo: Nodo, envuelve: Envoltura): string =>
  nodo.clase === 'constante' ||
  nodo.clase === 'nombre' ||
  nodo.clase === 'pareja' ||
  escribirMira(nodo, envuelve) !== null
    ? escribir(nodo, envuelve)
    : `(${escribir(nodo, envuelve)})`;

const escribirMira = (nodo: Nodo, envuelve: Envoltura): string | null =>
  nodo.clase === 'llamada' && nodo.funcion.clase === 'nombre' && nodo.funcion.cual === '!'
    ? `!${suelto(nodo.dato, envuelve)}`
    : null;

const signoDe = (nodo: Nodo): Signo | null =>
  nodo.clase === 'nombre' && (nodo.cual === '+' || nodo.cual === ':=') ? nodo.cual : null;

/** El signo de una operación con sus dos lados. */
const operacionDe = (nodo: Nodo): Signo | null =>
  nodo.clase === 'llamada' && nodo.funcion.clase === 'llamada' ? signoDe(nodo.funcion.funcion) : null;

/** Lo que va a un lado de un signo. Entre paréntesis si, sin ellos, se leería otra cosa. */
function deLado(nodo: Nodo, signo: Signo, derecho: boolean, envuelve: Envoltura): string {
  const suyo = operacionDe(nodo);
  if (suyo === null) return nodo.clase === 'llamada' ? escribir(nodo, envuelve) : suelto(nodo, envuelve);
  const seLeeBien = suyo === signo ? !derecho : suyo === '+';
  return seLeeBien ? escribir(nodo, envuelve) : `(${escribir(nodo, envuelve)})`;
}

/** El trozo de programa, con los paréntesis que hacen falta. A una suma a medias se le ve que le falta un lado. */
export const escribir = (nodo: Nodo, envuelve: Envoltura = talCual): string =>
  envuelve(nodo, textoDe(nodo, envuelve));

function textoDe(nodo: Nodo, envuelve: Envoltura): string {
  const texto = (uno: Nodo): string => escribir(uno, envuelve);
  switch (nodo.clase) {
    case 'constante':
      return String(nodo.valor);
    case 'nombre':
      return nodo.cual;
    case 'funcion':
      return `fn ${nodo.parametro} => ${texto(nodo.cuerpo)}`;
    case 'let':
      return `let ${nodo.nombre} = ${texto(nodo.valor)} in ${texto(nodo.cuerpo)}`;
    case 'pareja':
      return `(${texto(nodo.uno)}, ${texto(nodo.otro)})`;
    case 'llamada': {
      const { funcion, dato } = nodo;
      const mira = escribirMira(nodo, envuelve);
      if (mira !== null) return mira;
      const aMedias = signoDe(funcion);
      if (aMedias !== null) return `${deLado(dato, aMedias, false, envuelve)} ${aMedias}`;
      const signo = operacionDe(nodo);
      if (signo !== null) return `${texto(funcion)} ${deLado(dato, signo, true, envuelve)}`;
      const seguida = funcion.clase === 'llamada' && operacionDe(funcion) === null;
      const antes =
        escribirMira(funcion, envuelve) === null && (seguida || suelto(funcion, envuelve) === texto(funcion));
      return `${antes ? texto(funcion) : `(${texto(funcion)})`} ${suelto(dato, envuelve)}`;
    }
  }
}

/** Lo que lleva dentro cada trozo, de izquierda a derecha. */
export function dentroDe(nodo: Nodo): readonly Nodo[] {
  switch (nodo.clase) {
    case 'constante':
    case 'nombre':
      return [];
    case 'funcion':
      return [nodo.cuerpo];
    case 'llamada':
      return [nodo.funcion, nodo.dato];
    case 'let':
      return [nodo.valor, nodo.cuerpo];
    case 'pareja':
      return [nodo.uno, nodo.otro];
  }
}

/** El programa en tres: lo que hay delante de un trozo, el trozo y lo que hay detrás. */
export function partirPor(arbol: Nodo, numero: number): readonly [string, string, string] {
  // El programa va en un renglón, así que el salto de línea no puede ser suyo.
  const [antes = '', suyo = '', detras = ''] = escribir(arbol, (nodo, texto) =>
    nodo.numero === numero ? `\n${texto}\n` : texto,
  ).split('\n');
  return [antes, suyo, detras];
}
