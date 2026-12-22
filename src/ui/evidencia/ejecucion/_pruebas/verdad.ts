/**
 * Un C diminuto que se ejecuta de verdad y apunta de dónde sale cada valor mientras lo calcula.
 *
 * Sirve de vara de medir: los programas se hacen al azar, con números pequeños para que casi todo coincida con
 * casi todo, y lo que afirme el visor tiene que ser lo que pasó. Se para donde se para GDB: en cada línea, al
 * entrar en una función y nada más volver de ella.
 */
import { fc } from '@fast-check/vitest';
import type { DatoEnMemoria, InstanteDeEjecucion } from '#dominio/evidencia/evidencia.ts';
import type { Fuente } from '../expresiones.ts';
import { dato, instante, marco } from './fabrica.ts';

export const VARIABLES = ['a', 'b', 'c', 'i'] as const;
export const PUNTEROS = ['p', 'q'] as const;
type Variable = (typeof VARIABLES)[number];
type Puntero = (typeof PUNTEROS)[number];
export type Sitio = { t: 'var'; n: Variable } | { t: 'casilla'; e: Expr } | { t: 'sigue'; p: Puntero };

export type Expr =
  | { t: 'num'; n: number }
  | Sitio
  | { t: 'op'; op: string; a: Expr; b: Expr }
  | { t: 'elige'; c: Expr; a: Expr; b: Expr }
  | { t: 'cuenta'; n: Variable; op: '++' | '--' }
  | { t: 'llama'; a: Expr };

export type Direccion = { t: 'ptr'; n: Puntero } | { t: 'dir'; de: Sitio };

export type Orden =
  | { t: 'pon'; en: Sitio; op: string; e: Expr }
  | { t: 'apunta'; n: Puntero; e: Direccion }
  | { t: 'suma'; en: Sitio; op: '++' | '--'; delante: boolean }
  | { t: 'si'; c: Expr; a: Orden; b: Orden | null }
  | { t: 'imprime'; textos: string[]; es: Expr[]; flujo: boolean; ancho: number; salto: boolean };

export interface Bucle {
  t: 'para';
  declara: boolean;
  desde: Expr;
  tope: number;
  paso: Orden;
  cuerpo: Orden[];
  /** Con el cuerpo en la misma línea, dónde se para el depurador, si se para. */
  enUna: 'no' | 'nunca' | 'cada-vuelta' | 'cada-cuerpo';
}

export type Renglon = { t: 'ordenes'; ordenes: Orden[] } | Bucle;

type Valor = number | string;
type Procedencia = { fuentes: Fuente[] } | { direccion: string };

export interface Impreso {
  readonly fuentes: readonly Fuente[];
  readonly texto: string;
  readonly lugar: number;
}

/** Lo que ha pasado de verdad en un paso. */
export interface Paso {
  readonly escrito: ReadonlyMap<string, Procedencia>;
  readonly impresos: readonly Impreso[];
  readonly devuelto: readonly Fuente[] | null;
}

class Fuera extends Error {}

/** Todo lo que hay en la pila de `main`, en orden. */
const SITIOS: readonly string[] = [...VARIABLES, 'v[0]', 'v[1]', 'v[2]', ...PUNTEROS];

const id = (nombre: string): string => `m:${nombre}`;
const FUNCION = 'int f(int n) { return (n + 1) % 3; }';

export class Programa {
  readonly instantes: InstanteDeEjecucion[] = [];
  readonly pasos: Paso[] = [];
  readonly lineas: string[] = [FUNCION];
  readonly #memoria = new Map<string, Valor>();
  readonly #alReves: boolean;
  /** Lo que se escribe no se ve hasta que hay un salto de línea, como en un terminal. */
  readonly #conBufer: boolean;
  #escrito = new Map<string, Procedencia>();
  /** Con su sitio en toda la salida. */
  readonly #impresos: Impreso[] = [];
  #salida = '';
  /** Hasta dónde se había visto en la parada anterior. */
  #visto = 0;
  #linea = 1;
  #llamadas = 0;
  /** Dónde ha quedado escrito cada número. */
  readonly #lugares = new Map<object, number>();

  constructor(
    renglones: readonly Renglon[],
    valores: readonly number[],
    { alReves, conBufer }: { readonly alReves: boolean; readonly conBufer: boolean },
  ) {
    this.#alReves = alReves;
    this.#conBufer = conBufer;
    ['a', 'b', 'c', 'v[0]', 'v[1]', 'v[2]'].forEach((nombre, k) =>
      this.#memoria.set(id(nombre), valores[k] ?? 0),
    );
    this.#memoria.set(id('p'), id('a'));
    this.#memoria.set(id('q'), id('b'));
    const escritos = renglones.map((renglon) => this.#escribir(renglon));
    this.lineas.push('fin();');
    try {
      renglones.forEach((renglon, k) => {
        this.#hacer(renglon, escritos[k] ?? 0);
      });
      this.#parar(this.lineas.length);
    } catch (error) {
      if (!(error instanceof Fuera)) throw error;
    }
  }

  get texto(): string {
    return this.lineas.join('\n');
  }

  /** Lo que enseña fast-check cuando algo falla. */
  [fc.toStringMethod](): string {
    return `\n${this.texto}\n`;
  }

  // — Escribir el programa ————————————————————————————————————————————————————————————————

  #escribir(renglon: Renglon): number {
    const primera = this.lineas.length + 1;
    if (renglon.t === 'ordenes') {
      let linea = '';
      for (const orden of renglon.ordenes) linea = `${this.#orden(orden, linea === '' ? '' : `${linea} `)};`;
      this.lineas.push(linea);
      return primera;
    }
    let linea = `for (${renglon.declara ? 'int ' : ''}i = `;
    linea = `${this.#expr(renglon.desde, linea)}; i < ${renglon.tope}; `;
    linea = `${this.#orden(renglon.paso, linea)}) `;
    if (renglon.enUna !== 'no') {
      linea += renglon.cuerpo.length > 1 ? '{ ' : '';
      for (const orden of renglon.cuerpo) linea = `${this.#orden(orden, linea)}; `;
      this.lineas.push(renglon.cuerpo.length > 1 ? `${linea}}` : linea);
      return primera;
    }
    this.lineas.push(`${linea}{`);
    for (const orden of renglon.cuerpo) this.lineas.push(`${this.#orden(orden, '  ')};`);
    this.lineas.push('}');
    return primera;
  }

  #orden(orden: Orden, antes: string): string {
    switch (orden.t) {
      case 'pon':
        return this.#expr(orden.e, `${this.#expr(orden.en, antes)} ${orden.op} `);
      case 'apunta':
        return orden.e.t === 'ptr'
          ? `${antes}${orden.n} = ${orden.e.n}`
          : this.#expr(orden.e.de, `${antes}${orden.n} = &`);
      case 'suma': {
        if (!orden.delante && orden.en.t === 'sigue')
          return `${this.#expr(orden.en, `${antes}(`)})${orden.op}`;
        return orden.delante
          ? this.#expr(orden.en, antes + orden.op)
          : this.#expr(orden.en, antes) + orden.op;
      }
      case 'si': {
        const si = this.#orden(orden.a, `${this.#expr(orden.c, `${antes}if (`)}) `);
        return orden.b === null ? si : this.#orden(orden.b, `${si}; else `);
      }
      case 'imprime': {
        const { textos, es, flujo, ancho, salto } = orden;
        if (flujo) {
          let linea = `${antes}std::cout`;
          textos.forEach((texto, k) => {
            linea += ` << "${texto}"`;
            const e = es[k];
            if (e !== undefined) linea = this.#expr(e, `${linea} << `);
          });
          return salto ? `${linea} << '\\n'` : linea;
        }
        const hueco = ancho === 0 ? '%d' : `%${ancho}d`;
        const formato = textos.map((texto, k) => texto + (k < es.length ? hueco : '')).join('');
        let linea = `${antes}printf("${formato}${salto ? '\\n' : ''}"`;
        for (const e of es) linea = this.#expr(e, `${linea}, `);
        return `${linea})`;
      }
    }
  }

  #expr(e: Expr, antes: string): string {
    switch (e.t) {
      case 'num':
        this.#lugares.set(e, antes.length);
        return `${antes}${e.n}`;
      case 'var':
        return antes + e.n;
      case 'casilla':
        return `${this.#expr(e.e, `${antes}v[`)}]`;
      case 'sigue':
        return `${antes}*${e.p}`;
      case 'op':
        return `${this.#expr(e.b, `${this.#expr(e.a, `${antes}(`)} ${e.op} `)})`;
      case 'elige':
        return `${this.#expr(e.b, `${this.#expr(e.a, `${this.#expr(e.c, `${antes}(`)} ? `)} : `)})`;
      case 'cuenta':
        return `${antes}${e.n}${e.op}`;
      case 'llama':
        return `${this.#expr(e.a, `${antes}f(`)})`;
    }
  }

  // — Pararse ————————————————————————————————————————————————————————————————————————————

  #parar(linea: number, dentro?: number, devuelto?: { valor: number; fuentes: Fuente[] }): void {
    if (this.instantes.length >= 40) throw new Fuera();
    this.#linea = dentro === undefined ? linea : this.#linea;
    const suyos: DatoEnMemoria[] = [
      ...VARIABLES.map((nombre) => this.#dato(nombre)),
      dato(id('v'), {
        nombre: 'v',
        tipo: 'int [3]',
        bytes: 12,
        desplazamiento: 16,
        partes: [0, 1, 2].map((k) => this.#dato(`v[${k}]`, `[${k}]`)),
      }),
      ...PUNTEROS.map((nombre) => this.#dato(nombre)),
    ];
    const pila = [marco('m', 'main', suyos, this.#linea)];
    if (dentro !== undefined) {
      pila.push(
        marco(
          `f${this.#llamadas}`,
          'f',
          [dato(`f${this.#llamadas}:n`, { nombre: 'n', valor: String(dentro) })],
          1,
        ),
      );
    }
    const hasta = this.#conBufer ? this.#salida.lastIndexOf('\n') + 1 : this.#salida.length;
    this.instantes.push(
      instante({
        linea: dentro === undefined ? this.#linea : 1,
        pila,
        salida: this.#salida.slice(0, hasta),
        ...(devuelto !== undefined && {
          devuelto: { marco: `f${this.#llamadas}`, valor: String(devuelto.valor), apuntaA: null },
        }),
      }),
    );
    if (this.instantes.length > 1) {
      this.pasos.push({
        escrito: this.#escrito,
        impresos: this.#impresos
          .filter(({ lugar }) => lugar >= this.#visto && lugar < hasta)
          .map((impreso) => ({ ...impreso, lugar: impreso.lugar - this.#visto })),
        devuelto: devuelto?.fuentes ?? null,
      });
    }
    this.#escrito = new Map();
    this.#visto = hasta;
  }

  #dato(nombre: string, corto = nombre): DatoEnMemoria {
    const valor = this.#memoria.get(id(nombre));
    const lugar = SITIOS.indexOf(nombre);
    const desplazamiento = lugar * 4 + Math.max(0, lugar - SITIOS.indexOf('p')) * 4;
    const comun = { nombre: corto, tipo: typeof valor === 'string' ? 'int *' : 'int', desplazamiento };
    if (valor === undefined) return dato(id(nombre), { ...comun, estado: 'sin-inicializar' });
    return typeof valor === 'string'
      ? dato(id(nombre), { ...comun, bytes: 8, valor: `‹${valor}›`, apuntaA: valor })
      : dato(id(nombre), { ...comun, valor: String(valor) });
  }

  // — Ejecutarlo —————————————————————————————————————————————————————————————————————————

  #hacer(renglon: Renglon, linea: number): void {
    if (renglon.t === 'ordenes') {
      this.#parar(linea);
      for (const orden of renglon.ordenes) this.#ejecutar(orden);
      return;
    }
    if (renglon.declara) this.#memoria.delete(id('i'));
    this.#parar(linea);
    this.#ejecutar({ t: 'pon', en: { t: 'var', n: 'i' }, op: '=', e: renglon.desde });
    for (;;) {
      const cuenta = this.#memoria.get(id('i'));
      if (typeof cuenta !== 'number' || cuenta >= renglon.tope) break;
      renglon.cuerpo.forEach((orden, k) => {
        if (renglon.enUna === 'no') this.#parar(linea + 1 + k);
        if (renglon.enUna === 'cada-cuerpo' && k === 0) this.#parar(linea);
        this.#ejecutar(orden);
      });
      if (renglon.enUna === 'no' || renglon.enUna === 'cada-vuelta') this.#parar(linea);
      this.#ejecutar(renglon.paso);
      if (++this.#vueltas > 200) throw new Fuera();
    }
    if (renglon.declara) {
      this.#parar(this.lineas.length);
      this.#memoria.delete(id('i'));
    }
  }
  #vueltas = 0;

  #guardar(en: string, valor: Valor, de: Procedencia): void {
    this.#memoria.set(en, valor);
    this.#escrito.set(en, de);
  }

  #sitio(sitio: Sitio): { en: string; camino: Fuente[] } {
    if (sitio.t === 'var') return { en: id(sitio.n), camino: [] };
    if (sitio.t === 'sigue') {
      const en = this.#memoria.get(id(sitio.p));
      if (typeof en !== 'string') throw new Fuera();
      return { en, camino: [{ clase: 'dato', id: id(sitio.p), camino: true }] };
    }
    const { valor, fuentes } = this.#calcular(sitio.e);
    if (valor < 0 || valor > 2) throw new Fuera();
    const camino = fuentes.flatMap((fuente) =>
      fuente.clase === 'dato' ? [{ ...fuente, camino: true }] : [],
    );
    return { en: id(`v[${valor}]`), camino };
  }

  #leer({ en, camino }: { en: string; camino: Fuente[] }): { valor: number; fuentes: Fuente[] } {
    const valor = this.#memoria.get(en);
    if (typeof valor !== 'number') throw new Fuera();
    return { valor, fuentes: [...camino, { clase: 'dato', id: en, camino: false }] };
  }

  #ejecutar(orden: Orden): void {
    switch (orden.t) {
      case 'pon': {
        const e = this.#calcular(orden.e);
        const sitio = this.#sitio(orden.en);
        if (orden.op === '=') {
          this.#guardar(sitio.en, e.valor, { fuentes: e.fuentes });
          return;
        }
        const habia = this.#leer(sitio);
        const valor = operar(orden.op.slice(0, 1), habia.valor, e.valor);
        this.#guardar(sitio.en, valor, { fuentes: [...habia.fuentes, ...e.fuentes] });
        return;
      }
      case 'apunta': {
        if (orden.e.t === 'dir') {
          const { en } = this.#sitio(orden.e.de);
          this.#guardar(id(orden.n), en, { direccion: en });
          return;
        }
        const valor = this.#memoria.get(id(orden.e.n));
        if (typeof valor !== 'string') throw new Fuera();
        const fuente: Fuente = { clase: 'dato', id: id(orden.e.n), camino: false };
        this.#guardar(id(orden.n), valor, { fuentes: [fuente] });
        return;
      }
      case 'suma': {
        const sitio = this.#sitio(orden.en);
        const { valor, fuentes } = this.#leer(sitio);
        this.#guardar(sitio.en, valor + (orden.op === '++' ? 1 : -1), { fuentes });
        return;
      }
      case 'si':
        if (this.#calcular(orden.c).valor !== 0) this.#ejecutar(orden.a);
        else if (orden.b !== null) this.#ejecutar(orden.b);
        return;
      case 'imprime':
        this.#imprimir(orden);
    }
  }

  #imprimir({ textos, es, flujo, ancho, salto }: Orden & { t: 'imprime' }): void {
    const poner = (texto: string, fuentes: Fuente[]): void => {
      const lugar = this.#salida.length;
      const deLaMemoria = fuentes.some(({ clase }) => clase !== 'literal');
      if (deLaMemoria) this.#impresos.push({ fuentes, texto, lugar });
      this.#salida += texto;
    };
    if (flujo) {
      // En un `cout` se escribe un hueco antes de calcular el siguiente.
      textos.forEach((texto, k) => {
        this.#salida += texto;
        const e = es[k];
        if (e === undefined) return;
        const { valor, fuentes } = this.#calcular(e);
        poner(String(valor), fuentes);
      });
      if (salto) this.#salida += '\n';
      return;
    }
    const orden = es.map((_, k) => k);
    if (this.#alReves) orden.reverse();
    const valores = new Map(orden.map((k) => [k, this.#calcular(es[k] ?? { t: 'num', n: 0 })] as const));
    textos.forEach((texto, k) => {
      this.#salida += texto;
      const calculado = valores.get(k);
      if (calculado !== undefined) poner(String(calculado.valor).padStart(ancho), calculado.fuentes);
    });
    if (salto) this.#salida += '\n';
  }

  #calcular(e: Expr): { valor: number; fuentes: Fuente[] } {
    switch (e.t) {
      case 'num': {
        const desde = this.#lugares.get(e) ?? 0;
        const texto = String(e.n);
        return { valor: e.n, fuentes: [{ clase: 'literal', texto, desde, hasta: desde + texto.length }] };
      }
      case 'var':
      case 'casilla':
      case 'sigue':
        return this.#leer(this.#sitio(e));
      case 'cuenta': {
        const { valor, fuentes } = this.#leer({ en: id(e.n), camino: [] });
        this.#guardar(id(e.n), valor + (e.op === '++' ? 1 : -1), { fuentes });
        return { valor, fuentes };
      }
      case 'elige':
        return this.#calcular(e.c).valor === 0 ? this.#calcular(e.b) : this.#calcular(e.a);
      case 'op': {
        if (e.op === '&&' || e.op === '||') {
          const a = this.#calcular(e.a);
          if ((a.valor !== 0) === (e.op === '||'))
            return { valor: a.valor === 0 ? 0 : 1, fuentes: a.fuentes };
          const b = this.#calcular(e.b);
          return { valor: b.valor === 0 ? 0 : 1, fuentes: [...a.fuentes, ...b.fuentes] };
        }
        const b = this.#alReves ? this.#calcular(e.b) : null;
        const a = this.#calcular(e.a);
        const otro = b ?? this.#calcular(e.b);
        return { valor: operar(e.op, a.valor, otro.valor), fuentes: [...a.fuentes, ...otro.fuentes] };
      }
      case 'llama': {
        const { valor: n, fuentes } = this.#calcular(e.a);
        this.#llamadas++;
        this.#escrito.set(`f${this.#llamadas}:n`, { fuentes });
        this.#parar(1, n);
        const valor = (n + 1) % 3;
        const literal = (texto: string, desde: number): Fuente => ({
          clase: 'literal',
          texto,
          desde,
          hasta: desde + 1,
        });
        const de: Fuente[] = [
          { clase: 'dato', id: `f${this.#llamadas}:n`, camino: false },
          literal('1', FUNCION.indexOf('1')),
          literal('3', FUNCION.indexOf('3')),
        ];
        this.#parar(this.#linea, undefined, { valor, fuentes: de });
        return { valor, fuentes: [{ clase: 'devuelto' }] };
      }
    }
  }
}

function operar(op: string, a: number, b: number): number {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '%':
      if (b === 0) throw new Fuera();
      return a % b;
    case '<':
      return a < b ? 1 : 0;
    case '==':
      return a === b ? 1 : 0;
    default:
      throw new Error(`No sé hacer ${op}`);
  }
}
