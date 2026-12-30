/**
 * Un lenguaje de una página: funciones, cuentas con enteros y un `si`. No hay variables que cambien, así que da igual
 * cuándo se haga cada cuenta. Un `!` delante de un argumento obliga a calcularlo antes de llamar.
 */
import { citarCodigo } from '#dominio/texto/marcado.ts';

export type Signo = '+' | '-' | '*' | '/' | '==' | '<' | '>';

/** Cada trozo nombra a los suyos por su sitio en la lista del programa. */
export type Nodo =
  | { readonly clase: 'numero'; readonly valor: number }
  | { readonly clase: 'variable'; readonly nombre: string }
  | { readonly clase: 'cuenta'; readonly signo: Signo; readonly uno: number; readonly otro: number }
  | {
      readonly clase: 'si';
      readonly condicion: number;
      readonly entonces: number;
      readonly siNo: number;
    }
  | { readonly clase: 'llamada'; readonly funcion: string; readonly argumentos: readonly Argumento[] };

export interface Argumento {
  readonly nodo: number;
  readonly forzado: boolean;
}

export interface Funcion {
  readonly nombre: string;
  readonly parametros: readonly string[];
  readonly cuerpo: number;
}

export interface Programa {
  readonly nodos: readonly Nodo[];
  readonly funciones: readonly Funcion[];
  readonly principal: number;
}

export function nodoDe({ nodos }: Pick<Programa, 'nodos'>, cual: number): Nodo {
  const nodo = nodos[cual];
  if (nodo === undefined) throw new Error(`El programa no tiene el trozo ${cual}`);
  return nodo;
}

/* — Las palabras ————————————————————————————————————————————————————————— */

class NoSeEntiende extends Error {}
const FALTA_LA_CUENTA = 'Escribe en la última línea la cuenta que hay que hacer.';
const PALABRAS =
  /\s+|(?<nombre>[\p{L}_][\p{L}\p{N}_]*)|(?<numero>\d+)|(?<signo>==|[-+*/<>=(),!])|(?<suelto>.)/gu;

interface Ficha {
  readonly clase: 'nombre' | 'numero' | 'signo';
  readonly valor: string;
}

class Renglon {
  readonly #fichas: readonly Ficha[];
  readonly #linea: number;
  readonly nodos: Nodo[];
  #van = 0;

  constructor(texto: string, linea: number, nodos: Nodo[]) {
    this.#linea = linea;
    this.nodos = nodos;
    this.#fichas = [...texto.matchAll(PALABRAS)].flatMap(({ groups = {} }): readonly Ficha[] => {
      const { nombre, numero, signo, suelto } = groups;
      if (suelto !== undefined) this.falla(`Aquí sobra ${citarCodigo(suelto)}.`);
      if (nombre !== undefined) return [{ clase: 'nombre', valor: nombre }];
      if (numero !== undefined) return [{ clase: 'numero', valor: numero }];
      return signo === undefined ? [] : [{ clase: 'signo', valor: signo }];
    });
  }

  falla(porQue: string): never {
    throw new NoSeEntiende(`Línea ${this.#linea}. ${porQue}`);
  }

  get linea(): number {
    return this.#linea;
  }

  mira(cuantasMas = 0): Ficha | undefined {
    return this.#fichas[this.#van + cuantasMas];
  }

  sigue(...valores: readonly string[]): boolean {
    if (!valores.every((valor, lugar) => this.mira(lugar)?.valor === valor)) return false;
    this.#van += valores.length;
    return true;
  }

  coge(): Ficha {
    const ficha = this.mira() ?? this.falla('Aquí falta algo.');
    this.#van += 1;
    return ficha;
  }

  cierra(): void {
    if (!this.sigue(')')) this.falla('Falta un paréntesis que cierre.');
  }

  /** Es una definición si detrás del paréntesis que cierra viene un igual. */
  esDefinicion(): boolean {
    const cierra = this.#fichas.findIndex(({ valor }) => valor === ')');
    return (
      this.mira()?.clase === 'nombre' &&
      this.mira(1)?.valor === '(' &&
      this.#fichas[cierra + 1]?.valor === '='
    );
  }
}

/* — Las frases ——————————————————————————————————————————————————————————— */

/** De lo que menos ata a lo que más. */
const NIVELES: readonly (readonly Signo[])[] = [
  ['==', '<', '>'],
  ['+', '-'],
  ['*', '/'],
];
const RESERVADAS: ReadonlySet<string> = new Set(['si', 'entonces', 'no']);

/** Las llamadas que hay que comprobar al final, cuando ya se conocen todas las funciones. */
interface Pendiente {
  readonly renglon: Renglon;
  readonly funcion: string;
  readonly cuantos: number;
}

const poner = (renglon: Renglon, nodo: Nodo): number => renglon.nodos.push(nodo) - 1;

class Lector {
  readonly #renglon: Renglon;
  readonly #parametros: readonly string[];
  readonly #pendientes: Pendiente[];

  constructor(renglon: Renglon, parametros: readonly string[], pendientes: Pendiente[]) {
    this.#renglon = renglon;
    this.#parametros = parametros;
    this.#pendientes = pendientes;
  }

  entero(): number {
    const renglon = this.#renglon;
    if (!renglon.sigue('si')) return this.#nivel(0);
    const condicion = this.entero();
    if (!renglon.sigue('entonces')) renglon.falla('A este `si` le falta el `entonces`.');
    const entonces = this.entero();
    if (!renglon.sigue('si', 'no')) renglon.falla('A este `si` le falta el `si no`.');
    return poner(renglon, { clase: 'si', condicion, entonces, siNo: this.entero() });
  }

  #nivel(cual: number): number {
    const signos = NIVELES[cual];
    if (signos === undefined) return this.#suelto();
    let uno = this.#nivel(cual + 1);
    for (;;) {
      const signo = signos.find((este) => this.#renglon.sigue(este));
      if (signo === undefined) return uno;
      uno = poner(this.#renglon, { clase: 'cuenta', signo, uno, otro: this.#nivel(cual + 1) });
    }
  }

  #suelto(): number {
    const renglon = this.#renglon;
    if (renglon.sigue('(')) {
      const dentro = this.entero();
      renglon.cierra();
      return dentro;
    }
    if (renglon.sigue('!')) renglon.falla('El `!` solo va delante de un argumento.');
    const negativo = renglon.sigue('-');
    const { clase, valor } = renglon.coge();
    if (clase === 'numero')
      return poner(renglon, { clase: 'numero', valor: negativo ? -Number(valor) : Number(valor) });
    if (clase === 'signo' || negativo || RESERVADAS.has(valor))
      return renglon.falla(`Aquí sobra ${citarCodigo(valor)}.`);
    if (renglon.sigue('(')) return this.#llamada(valor);
    if (!this.#parametros.includes(valor)) renglon.falla(`No se sabe qué es \`${valor}\`.`);
    return poner(renglon, { clase: 'variable', nombre: valor });
  }

  #llamada(funcion: string): number {
    const renglon = this.#renglon;
    const argumentos: Argumento[] = [];
    while (renglon.mira()?.valor !== ')') {
      if (argumentos.length > 0 && !renglon.sigue(',')) renglon.cierra();
      const forzado = renglon.sigue('!');
      argumentos.push({ nodo: this.entero(), forzado });
    }
    renglon.cierra();
    this.#pendientes.push({ renglon, funcion, cuantos: argumentos.length });
    return poner(renglon, { clase: 'llamada', funcion, argumentos });
  }
}

function leerParametros(renglon: Renglon): readonly string[] {
  const parametros: string[] = [];
  while (!renglon.sigue(')')) {
    if (parametros.length > 0 && !renglon.sigue(',')) renglon.cierra();
    const { clase, valor } = renglon.coge();
    if (clase !== 'nombre') renglon.falla(`Aquí sobra ${citarCodigo(valor)}.`);
    if (parametros.includes(valor)) renglon.falla(`Hay dos parámetros que se llaman \`${valor}\`.`);
    parametros.push(valor);
  }
  return parametros;
}

function leerTodo(texto: string): Programa {
  const nodos: Nodo[] = [];
  const renglones = texto.split('\n').flatMap((linea, lugar) => {
    const renglon = new Renglon(linea, lugar + 1, nodos);
    return renglon.mira() === undefined ? [] : [renglon];
  });
  const ultimo = renglones.at(-1);
  if (ultimo === undefined || ultimo.esDefinicion()) throw new NoSeEntiende(FALTA_LA_CUENTA);
  const funciones: Funcion[] = [];
  const pendientes: Pendiente[] = [];
  const cuerpoDe = (renglon: Renglon, parametros: readonly string[]): number => {
    const cuerpo = new Lector(renglon, parametros, pendientes).entero();
    const sobra = renglon.mira();
    return sobra === undefined ? cuerpo : renglon.falla(`Aquí sobra ${citarCodigo(sobra.valor)}.`);
  };
  for (const renglon of renglones.slice(0, -1)) {
    if (!renglon.esDefinicion())
      renglon.falla('Aquí va una definición, como `doble(x) = x + x`. La cuenta va la última.');
    const { valor: nombre } = renglon.coge();
    if (funciones.some((otra) => otra.nombre === nombre))
      renglon.falla(`Ya hay otra función que se llama \`${nombre}\`.`);
    renglon.sigue('(');
    const parametros = leerParametros(renglon);
    renglon.sigue('=');
    funciones.push({ nombre, parametros, cuerpo: cuerpoDe(renglon, parametros) });
  }
  const principal = cuerpoDe(ultimo, []);
  for (const { renglon, funcion, cuantos } of pendientes) {
    const suya = funciones.find(({ nombre }) => nombre === funcion);
    if (suya === undefined) return renglon.falla(`No hay ninguna función que se llame \`${funcion}\`.`);
    const { length } = suya.parametros;
    if (length !== cuantos)
      renglon.falla(`A \`${funcion}\` hay que darle ${length} ${length === 1 ? 'argumento' : 'argumentos'}.`);
  }
  return { nodos, funciones, principal };
}

/** El programa, o la frase que dice qué no se entiende y en qué línea. */
export function leer(texto: string): Programa | { readonly error: string } {
  try {
    return leerTodo(texto);
  } catch (fallo) {
    if (fallo instanceof NoSeEntiende) return { error: fallo.message };
    throw fallo;
  }
}

/* — Lo que se saca de un trozo —————————————————————————————————————————————————— */

/** Las variables que hacen falta para calcular un trozo. */
export function libresDe(programa: Programa, cual: number): ReadonlySet<string> {
  const nodo = nodoDe(programa, cual);
  const de = (...unos: readonly number[]): ReadonlySet<string> =>
    new Set(unos.flatMap((uno) => [...libresDe(programa, uno)]));
  switch (nodo.clase) {
    case 'numero':
      return new Set();
    case 'variable':
      return new Set([nodo.nombre]);
    case 'cuenta':
      return de(nodo.uno, nodo.otro);
    case 'si':
      return de(nodo.condicion, nodo.entonces, nodo.siNo);
    case 'llamada':
      return de(...nodo.argumentos.map(({ nodo: suyo }) => suyo));
  }
}

/** Cuánto ata cada trozo. El `si` es lo que menos, y un número o una llamada no se parten. */
function fuerzaDe(nodo: Nodo): number {
  if (nodo.clase === 'si') return 0;
  return nodo.clase === 'cuenta'
    ? 1 + NIVELES.findIndex((signos) => signos.includes(nodo.signo))
    : NIVELES.length + 1;
}

/** Un trozo como se escribiría, con los paréntesis justos. Las variables se pueden cambiar por otra cosa. */
export function escribir(
  programa: Programa,
  cual: number,
  variable: (nombre: string) => string = (nombre) => nombre,
): string {
  const nodo = nodoDe(programa, cual);
  const con = (otro: number, minima: number): string => {
    const texto = escribir(programa, otro, variable);
    return fuerzaDe(nodoDe(programa, otro)) < minima ? `(${texto})` : texto;
  };
  switch (nodo.clase) {
    case 'numero':
      return String(nodo.valor);
    case 'variable':
      return variable(nodo.nombre);
    case 'cuenta': {
      const suya = fuerzaDe(nodo);
      return `${con(nodo.uno, suya)} ${nodo.signo} ${con(nodo.otro, suya + 1)}`;
    }
    case 'si':
      return `si ${con(nodo.condicion, 1)} entonces ${con(nodo.entonces, 1)} si no ${con(nodo.siNo, 0)}`;
    case 'llamada': {
      const argumentos = nodo.argumentos.map(({ nodo: suyo, forzado }) =>
        forzado ? `!${con(suyo, NIVELES.length + 1)}` : con(suyo, 0),
      );
      return `${nodo.funcion}(${argumentos.join(', ')})`;
    }
  }
}
