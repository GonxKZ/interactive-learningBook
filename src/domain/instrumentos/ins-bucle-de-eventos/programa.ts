/**
 * Un trozo pequeño de JavaScript: escribir, temporizadores, promesas ya cumplidas y funciones `async`. Es lo justo para
 * que un programa escrito aquí dé en Node lo mismo.
 */
import { citarCodigo } from '#dominio/texto/marcado.ts';

/** Lo que se escribe o se le da a una función: un texto entre comillas, o el parámetro que lo tiene. */
export type Texto = { readonly literal: string } | { readonly parametro: string };

/** Cada sentencia es una línea en marcha. Las funciones van por su número en la lista del programa. */
export type Sentencia = { readonly linea: number } & (
  | { readonly tipo: 'escribe'; readonly textos: readonly Texto[] }
  | { readonly tipo: 'temporizador'; readonly funcion: number; readonly milisegundos: number }
  /** `Promise.resolve()` y las funciones de sus `then`. */
  | { readonly tipo: 'cumplida'; readonly detras: readonly number[] }
  | {
      readonly tipo: 'llama';
      readonly funcion: number;
      readonly valores: readonly Texto[];
      readonly detras: readonly number[];
    }
  /** `await null`, o `await` con la función a la que llama. */
  | { readonly tipo: 'espera'; readonly funcion: number | null; readonly valores: readonly Texto[] }
);

export interface Funcion {
  /** `null`, si se ha escrito donde se usa. */
  readonly nombre: string | null;
  /** Donde empieza. */
  readonly linea: number;
  readonly asincrona: boolean;
  /** Escrita sin llaves, así que devuelve lo que dé su única sentencia. */
  readonly devuelve: boolean;
  readonly parametros: readonly string[];
  readonly sentencias: readonly Sentencia[];
}

export interface Programa {
  readonly lineas: readonly string[];
  /** La primera es el programa entero, que hace de función `async`: en un módulo se puede esperar en cualquier sitio. */
  readonly funciones: readonly [Funcion, ...Funcion[]];
}

export const LINEAS = 20;
/** Lo que espera Node como poco, aunque se le pida cero. */
const MINIMO = 1;

class NoSeEntiende extends Error {}

/* — Las palabras ————————————————————————————————————————————————————————— */

interface Ficha {
  readonly clase: 'nombre' | 'texto' | 'numero' | 'signo';
  readonly valor: string;
  readonly linea: number;
}

const FICHAS =
  /\s+|\/\/.*|(?<nombre>[\p{L}_$][\p{L}\p{N}_$]*)|(?<numero>\d[\d_]*)|'(?<simple>[^'\n]*)'|"(?<doble>[^"\n]*)"|(?<signo>=>|[(){},;.=])|(?<suelto>.)/gu;

function trocear(linea: string, numero: number): readonly Ficha[] {
  const fichas: Ficha[] = [];
  for (const { groups = {} } of linea.matchAll(FICHAS)) {
    const { nombre, numero: cifras, simple, doble, signo, suelto } = groups;
    const poner = (clase: Ficha['clase'], valor: string): void => {
      fichas.push({ clase, valor, linea: numero });
    };
    if (nombre !== undefined) poner('nombre', nombre);
    else if (cifras !== undefined) poner('numero', cifras);
    else if (simple !== undefined || doble !== undefined) poner('texto', simple ?? doble ?? '');
    else if (signo !== undefined) poner('signo', signo);
    else if (suelto === `'` || suelto === '"') fallar(numero, 'Falta la comilla que cierra el texto.');
    else if (suelto !== undefined) fallar(numero, `Aquí sobra ${citarCodigo(suelto)}.`);
  }
  return fichas;
}

function fallar(linea: number, porQue: string): never {
  throw new NoSeEntiende(`Línea ${linea}. ${porQue}`);
}

/* — Las frases ——————————————————————————————————————————————————————————— */

const DE_OTRO: Readonly<Record<string, string>> = {
  const: 'Aquí no hay variables. Escribe el texto entre comillas, donde haga falta.',
  if: 'Aquí no hay `if` ni bucles. Una función puede volver a apuntarse a sí misma.',
};
const IGUAL_QUE: Readonly<Record<string, string>> = { let: 'const', var: 'const', for: 'if', while: 'if' };
const FALTA_LA_FUNCION = "Aquí va una función, como `() => console.log('uno')`.";

interface Declarada {
  readonly numero: number;
  readonly nombre: string;
  readonly asincrona: boolean;
  readonly parametros: readonly string[];
}

/** Dónde se está leyendo: qué parámetros se ven y si se puede esperar. */
interface Dentro {
  readonly parametros: readonly string[];
  readonly asincrona: boolean;
}

class Lector {
  readonly #fichas: readonly Ficha[];
  readonly #ultima: number;
  readonly #declaradas: readonly Declarada[];
  readonly funciones: Funcion[];
  #van = 0;

  constructor(fichas: readonly Ficha[]) {
    this.#fichas = fichas;
    this.#ultima = fichas.at(-1)?.linea ?? 1;
    this.#declaradas = declaradasEn(fichas);
    const vacia: Funcion = {
      nombre: null,
      linea: 1,
      asincrona: true,
      devuelve: false,
      parametros: [],
      sentencias: [],
    };
    this.funciones = [vacia, ...this.#declaradas.map(() => vacia)];
  }

  programa(): void {
    const sentencias = this.#sentencias(
      { parametros: [], asincrona: true },
      () => this.#mira() === undefined,
    );
    this.funciones[0] = {
      nombre: null,
      linea: 1,
      asincrona: true,
      devuelve: false,
      parametros: [],
      sentencias,
    };
  }

  /* Las palabras, de una en una. */

  #mira(cuantasMas = 0): Ficha | undefined {
    return this.#fichas[this.#van + cuantasMas];
  }

  #es(valor: string, cuantasMas = 0): boolean {
    const ficha = this.#mira(cuantasMas);
    return ficha !== undefined && ficha.clase !== 'texto' && ficha.valor === valor;
  }

  #linea(): number {
    return this.#mira()?.linea ?? this.#ultima;
  }

  /** Lo que viene seguido, si es eso. */
  #sigue(...valores: readonly string[]): boolean {
    if (!valores.every((valor, lugar) => this.#es(valor, lugar))) return false;
    this.#van += valores.length;
    return true;
  }

  #pide(valor: string): void {
    if (this.#sigue(valor)) return;
    fallar(this.#linea(), valor === '}' ? 'Falta la llave que cierra.' : `Aquí falta \`${valor}\`.`);
  }

  /* Lo que hay dentro de unas llaves, o en el programa entero. */

  #sentencias(dentro: Dentro, acaba: () => boolean, deFuera = true): readonly Sentencia[] {
    const todas: Sentencia[] = [];
    while (!acaba()) {
      if (this.#sigue(';')) continue;
      const linea = this.#linea();
      if (this.#mira() === undefined) fallar(linea, 'Falta la llave que cierra.');
      if (this.#es('function') || (this.#es('async') && this.#es('function', 1))) {
        if (!deFuera) fallar(linea, 'Las funciones con nombre van fuera de las demás.');
        this.#declaracion();
        continue;
      }
      todas.push(this.#sentencia(dentro));
      const [antes, despues] = [this.#mira(-1), this.#mira()];
      if (!this.#es(';') && despues !== undefined && !acaba() && despues.linea === antes?.linea)
        fallar(despues.linea, 'Entre una cosa y otra va un punto y coma.');
    }
    return todas;
  }

  #cuerpo(dentro: Dentro): readonly Sentencia[] {
    this.#pide('{');
    const sentencias = this.#sentencias(dentro, () => this.#es('}'), false);
    this.#pide('}');
    return sentencias;
  }

  #declaracion(): void {
    const linea = this.#linea();
    const asincrona = this.#sigue('async');
    this.#pide('function');
    const nombre = this.#mira()?.valor;
    const suya = this.#declaradas.find((una) => una.nombre === nombre);
    if (suya === undefined) return fallar(linea, 'A esta función le falta el nombre.');
    // El nombre y los paréntesis ya se han leído al buscar las que hay.
    while (!this.#es('{') && this.#mira() !== undefined) this.#van += 1;
    const { parametros, numero } = suya;
    const sentencias = this.#cuerpo({ parametros, asincrona });
    this.funciones[numero] = {
      nombre: suya.nombre,
      linea,
      asincrona,
      devuelve: false,
      parametros,
      sentencias,
    };
  }

  #sentencia(dentro: Dentro): Sentencia {
    const linea = this.#linea();
    if (this.#sigue('console', '.', 'log')) return { tipo: 'escribe', linea, textos: this.#textos(dentro) };
    if (this.#sigue('setTimeout', '(')) {
      const funcion = this.#funcion(dentro);
      const milisegundos = Math.max(MINIMO, this.#sigue(',') ? this.#milisegundos() : 0);
      this.#pide(')');
      return { tipo: 'temporizador', linea, funcion, milisegundos };
    }
    if (this.#sigue('Promise', '.', 'resolve', '(', ')')) {
      const detras = this.#cadena(dentro);
      if (detras.length === 0)
        fallar(linea, 'A esta promesa le falta un `.then` con lo que hay que hacer después.');
      return { tipo: 'cumplida', linea, detras };
    }
    if (this.#sigue('await')) {
      if (!dentro.asincrona) fallar(linea, '`await` solo puede ir en una función `async`.');
      if (this.#sigue('null')) return { tipo: 'espera', linea, funcion: null, valores: [] };
      const { numero, valores } = this.#llamada(dentro);
      return { tipo: 'espera', linea, funcion: numero, valores };
    }
    const { numero, valores, asincrona, nombre } = this.#llamada(dentro);
    if (!asincrona && this.#es('.'))
      fallar(linea, `\`${nombre}\` no es \`async\`, así que no da ninguna promesa y no tiene \`then\`.`);
    return { tipo: 'llama', linea, funcion: numero, valores, detras: this.#cadena(dentro) };
  }

  /** Los `.then` que cuelgan de una promesa. */
  #cadena(dentro: Dentro): readonly number[] {
    const detras: number[] = [];
    while (this.#sigue('.')) {
      if (!this.#sigue('then', '('))
        fallar(this.#linea(), 'Aquí solo hay `then`, porque ninguna promesa falla.');
      detras.push(this.#funcion(dentro));
      this.#pide(')');
    }
    return detras;
  }

  #llamada(dentro: Dentro): Declarada & { readonly valores: readonly Texto[] } {
    const ficha = this.#mira();
    const linea = this.#linea();
    if (ficha === undefined) return fallar(linea, 'Aquí falta algo.');
    if (ficha.clase !== 'nombre') return fallar(linea, `Aquí sobra ${citarCodigo(ficha.valor)}.`);
    const deOtro = DE_OTRO[IGUAL_QUE[ficha.valor] ?? ficha.valor];
    if (deOtro !== undefined) fallar(linea, deOtro);
    this.#van += 1;
    const suya = this.#declarada(ficha);
    const valores = this.#textos(dentro);
    if (valores.length !== suya.parametros.length) fallar(linea, leFaltan(suya));
    return { ...suya, valores };
  }

  #declarada({ valor, linea }: Ficha): Declarada {
    return (
      this.#declaradas.find(({ nombre }) => nombre === valor) ??
      fallar(linea, `No hay ninguna función que se llame \`${valor}\`.`)
    );
  }

  #textos({ parametros }: Dentro): readonly Texto[] {
    this.#pide('(');
    const textos: Texto[] = [];
    while (!this.#sigue(')')) {
      if (textos.length > 0) this.#pide(',');
      const ficha = this.#mira();
      if (ficha === undefined) return fallar(this.#ultima, 'Aquí falta `)`.');
      this.#van += 1;
      if (ficha.clase === 'texto' || ficha.clase === 'numero') textos.push({ literal: ficha.valor });
      else if (parametros.includes(ficha.valor)) textos.push({ parametro: ficha.valor });
      else if (ficha.clase === 'nombre')
        fallar(ficha.linea, `No se sabe qué es \`${ficha.valor}\`. Los textos van entre comillas.`);
      else fallar(ficha.linea, `Aquí sobra ${citarCodigo(ficha.valor)}.`);
    }
    return textos;
  }

  #milisegundos(): number {
    const ficha = this.#mira();
    if (ficha?.clase !== 'numero') return fallar(this.#linea(), 'Aquí van los milisegundos, con cifras.');
    this.#van += 1;
    return Number(ficha.valor.replaceAll('_', ''));
  }

  /** Lo que se da para después: una función escrita allí mismo, o el nombre de otra. */
  #funcion(dentro: Dentro): number {
    const linea = this.#linea();
    const asincrona = this.#es('async') && this.#sigue('async');
    if (this.#sigue('(', ')', '=>')) {
      const numero = this.funciones.length;
      const suya = { nombre: null, linea, asincrona, parametros: [], sentencias: [] };
      this.funciones.push({ ...suya, devuelve: false });
      const desde: Dentro = { ...dentro, asincrona };
      const conLlaves = this.#es('{');
      const sentencias = conLlaves ? this.#cuerpo(desde) : [this.#sentencia(desde)];
      this.funciones[numero] = { ...suya, devuelve: !conLlaves, sentencias };
      return numero;
    }
    const ficha = this.#mira();
    if (asincrona || ficha?.clase !== 'nombre' || this.#es('.', 1) || this.#es('(', 1))
      return fallar(linea, FALTA_LA_FUNCION);
    this.#van += 1;
    const suya = this.#declarada(ficha);
    if (suya.parametros.length > 0)
      fallar(linea, `${leFaltan(suya)} Llámala dentro de \`() => ${suya.nombre}(…)\`.`);
    return suya.numero;
  }
}

const leFaltan = ({ nombre, parametros }: Declarada): string =>
  parametros.length === 0
    ? `A \`${nombre}\` no hay que darle nada.`
    : `A \`${nombre}\` hay que darle ${parametros.length === 1 ? 'un texto' : `${parametros.length} textos`}.`;

/** Las funciones con nombre, que se pueden usar antes de llegar a ellas. */
function declaradasEn(fichas: readonly Ficha[]): readonly Declarada[] {
  const todas: Declarada[] = [];
  fichas.forEach(({ valor, clase }, lugar) => {
    const suyo = fichas[lugar + 1];
    if (clase !== 'nombre' || valor !== 'function' || suyo?.clase !== 'nombre') return;
    const { valor: nombre, linea } = suyo;
    if (todas.some((otra) => otra.nombre === nombre))
      fallar(linea, `Ya hay otra función que se llama \`${nombre}\`.`);
    const abre = lugar + 2;
    const cierra = fichas.findIndex((ficha, sitio) => sitio > abre && ficha.valor === ')');
    const dentro = fichas.slice(abre + 1, Math.max(abre + 1, cierra));
    todas.push({
      numero: todas.length + 1,
      nombre,
      asincrona: fichas[lugar - 1]?.valor === 'async',
      parametros: dentro.filter((ficha) => ficha.clase === 'nombre').map((ficha) => ficha.valor),
    });
  });
  return todas;
}

/** El programa, o la frase que dice qué no se entiende y en qué línea. */
export function leer(texto: string): Programa | { readonly error: string } {
  const lineas = texto.trimEnd().split('\n');
  if (lineas.length > LINEAS) return { error: `Caben ${LINEAS} líneas y hay ${lineas.length}.` };
  try {
    const fichas = lineas.flatMap((linea, lugar) => trocear(linea, lugar + 1));
    if (fichas.length === 0) return { error: 'Escribe al menos una línea.' };
    const lector = new Lector(fichas);
    lector.programa();
    const [principal, ...demas] = lector.funciones;
    if (principal === undefined) return { error: 'Escribe al menos una línea.' };
    return { lineas, funciones: [principal, ...demas] };
  } catch (fallo) {
    if (fallo instanceof NoSeEntiende) return { error: fallo.message };
    throw fallo;
  }
}
