import type { Sitio } from './arbol.ts';
import { INSTRUCCIONES, NATIVAS, dosBytes } from './codigo.ts';
import type { Modulo, Nombre, Trozo } from './codigo.ts';

// region: valores
export type Valor =
  | bigint
  | number
  | boolean
  | string
  | null
  | Valor[] // una estructura: sus campos, en orden
  | Clausura
  | { nativa: string };
export type Clausura = { trozo: Trozo; capturas: Celda[] };
// endregion

// region: celdas
/** Mientras la variable está en la pila, `lugar` dice dónde. Después
 *  `lugar` es `null` y la variable es `valor`. */
export type Celda = { lugar: number | null; valor: Valor };
// endregion

// region: marcos
export type Marco = {
  funcion: Clausura;
  /** El byte por el que va. */
  donde: number;
  /** El lugar de la pila donde está su variable 0. */
  base: number;
};
// endregion

export class Fallo extends Error {
  clase: string;
  sitio: Sitio;
  constructor(clase: string, sitio: Sitio) {
    super(clase);
    this.clase = clase;
    this.sitio = sitio;
  }
}

export class Maquina {
  modulo: Modulo;
  globales: Valor[];
  pila: Valor[] = [];
  marcos: Marco[] = [];
  /** Las celdas de variables que siguen en la pila. */
  abiertas: Celda[] = [];
  gastado = 0;
  /** De qué parte del programa sale lo que se está haciendo. */
  sitio: Sitio = { linea: 0, columna: 0 };
  escribe: (linea: string) => void = (linea) => console.log(linea);
  /** Quien quiera mirar antes de cada instrucción se apunta aquí. */
  mira: (nombre: Nombre, marco: Marco) => void = () => {};

  constructor(modulo: Modulo) {
    this.modulo = modulo;
    const nativas = NATIVAS.slice(0, 5).map((nativa) => ({ nativa }));
    this.globales = [1, 100, ...nativas];
  }

  /** Calcula el valor de cada declaración, en orden. */
  carga(): void {
    for (const trozo of this.modulo.declaraciones) {
      this.gastado = 0;
      const funcion = { trozo, capturas: [] };
      this.pila = [funcion];
      this.marcos = [{ funcion, donde: 0, base: 1 }];
      this.globales.push(this.corre());
    }
  }

  llama(nombre: string): Valor {
    const { globales } = this.modulo;
    const numero = globales.findLastIndex((g) => g.nombre === nombre);
    this.gastado = 0;
    this.pila = [this.globales[numero] ?? null];
    this.entra(0);
    return this.corre();
  }

  // region: corre
  /** Una instrucción detrás de otra, hasta que no quedan marcos. */
  corre(): Valor {
    for (;;) {
      const marco = this.marcos.at(-1);
      if (marco === undefined) return this.saca();
      const { bytes, sitios } = marco.funcion.trozo;
      const [nombre] = INSTRUCCIONES[bytes[marco.donde] ?? -1] ?? [];
      if (nombre === undefined) throw new Error('aquí no hay código');
      this.sitio = sitios.get(marco.donde) ?? this.sitio;
      this.mira(nombre, marco);
      marco.donde += 1;
      this.haz(nombre, marco);
    }
  }
  // endregion

  // region: pila
  mete(valor: Valor): void {
    this.pila.push(valor);
  }
  saca(): Valor {
    const valor = this.pila.pop();
    if (valor === undefined) throw new Error('la pila está vacía');
    return valor;
  }
  // endregion

  // region: operando
  /** El número que viene detrás. Deja `donde` en lo siguiente. */
  lee(marco: Marco, ancho: 1 | 2 = 2): number {
    const { bytes } = marco.funcion.trozo;
    const { donde } = marco;
    marco.donde += ancho;
    return ancho === 1 ? (bytes[donde] ?? 0) : dosBytes(bytes, donde);
  }
  // endregion

  haz(nombre: Nombre, marco: Marco): void {
    const { pila } = this;
    switch (nombre) {
      // region: cargas
      case 'CONST': {
        const valor = marco.funcion.trozo.constantes[this.lee(marco)];
        if (valor === undefined || esTrozo(valor))
          throw new Error('CONST');
        return this.mete(valor);
      }
      case 'LOCAL_CARGA':
        return this.mete(pila[marco.base + this.lee(marco)] ?? null);
      case 'LOCAL_GUARDA':
        pila[marco.base + this.lee(marco)] = this.saca();
        return;
      // endregion
      case 'CIERTO':
        return this.mete(true);
      case 'FALSO':
        return this.mete(false);
      case 'NADA':
        return this.mete(null);
      case 'GLOBAL_CARGA':
        return this.mete(this.globales[this.lee(marco)] ?? null);
      // region: capturas
      case 'CAPTURA_CARGA': {
        const celda = this.celda(marco);
        const { lugar, valor } = celda;
        return this.mete(lugar === null ? valor : (pila[lugar] ?? null));
      }
      case 'CAPTURA_GUARDA': {
        const celda = this.celda(marco);
        if (celda.lugar === null) celda.valor = this.saca();
        else pila[celda.lugar] = this.saca();
        return;
      }
      case 'CIERRA_CAPTURA':
        this.cierra(pila.length - 1);
        pila.pop();
        return;
      // endregion

      // region: cuentas
      case 'SUMA_E':
        return this.conEnteros((a, b) => a + b);
      case 'RESTA_E':
        return this.conEnteros((a, b) => a - b);
      case 'MUL_E':
        return this.conEnteros((a, b) => a * b);
      case 'DIV_E':
        return this.conEnteros((a, b) => a / this.divisor(b));
      case 'MOD_E':
        return this.conEnteros((a, b) => a % this.divisor(b));
      case 'SUMA_N':
        return this.conReales((a, b) => a + b);
      case 'RESTA_N':
        return this.conReales((a, b) => a - b);
      case 'MUL_N':
        return this.conReales((a, b) => a * b);
      case 'DIV_N':
        return this.conReales((a, b) => a / b);
      case 'MOD_N':
        return this.conReales((a, b) => a % b);
      // endregion
      case 'NEG_E':
        return this.mete(this.siCabe(-ent(this.saca())));
      case 'NEG_N':
        return this.mete(-Number(this.saca()));
      case 'NO':
        return this.mete(this.saca() === false);
      case 'UNE': {
        const b = String(this.saca());
        const a = String(this.saca());
        this.gasta(coste(bytesDe(a) + bytesDe(b)));
        return this.mete(a + b);
      }
      case 'IGUAL_T': {
        const b = String(this.saca());
        const a = String(this.saca());
        this.gasta(coste(Math.min(bytesDe(a), bytesDe(b))));
        return this.mete(a === b);
      }
      case 'IGUAL_E':
      case 'IGUAL_N':
      case 'IGUAL_B':
        return this.compara((a, b) => a === b);
      case 'MENOR_E':
      case 'MENOR_N':
        return this.compara((a, b) => a < b);
      case 'MENOR_IG_E':
      case 'MENOR_IG_N':
        return this.compara((a, b) => a <= b);
      case 'MAYOR_E':
      case 'MAYOR_N':
        return this.compara((a, b) => a > b);
      case 'MAYOR_IG_E':
      case 'MAYOR_IG_N':
        return this.compara((a, b) => a >= b);

      // region: saltos
      case 'SALTA':
        return this.salta(marco, true);
      case 'SALTA_SI_FALSO':
        return this.salta(marco, this.saca() === false);
      case 'SALTA_SI_FALSO_QUEDA':
        return this.salta(marco, pila.at(-1) === false);
      case 'SALTA_SI_CIERTO_QUEDA':
        return this.salta(marco, pila.at(-1) === true);
      case 'VUELTA': {
        const distancia = this.lee(marco);
        marco.donde -= distancia;
        return;
      }
      case 'GASTA':
        return this.gasta(1);
      // endregion

      // region: estructuras
      case 'NUEVO': {
        const cuantos = this.modulo.tamanos[this.lee(marco)] ?? 0;
        return this.mete(Array.from({ length: cuantos }, () => null));
      }
      case 'COPIA':
        return this.mete([...campos(this.saca())]);
      case 'FIJA': {
        const valor = this.saca();
        campos(pila.at(-1))[this.lee(marco)] = valor;
        return;
      }
      case 'CAMPO':
        return this.mete(campos(this.saca())[this.lee(marco)] ?? null);
      // endregion

      // region: clausura
      case 'CLAUSURA': {
        const { trozo, capturas } = marco.funcion;
        const suyo = trozo.constantes[this.lee(marco)];
        if (!esTrozo(suyo)) throw new Error('CLAUSURA');
        const celdas = suyo.capturas.map(() => {
          const esLocal = this.lee(marco, 1) === 1;
          const numero = this.lee(marco);
          return esLocal
            ? this.abre(marco.base + numero)
            : hay(capturas[numero]);
        });
        return this.mete({ trozo: suyo, capturas: celdas });
      }
      // endregion
      // region: llamadas
      case 'LLAMA':
        return this.entra(this.lee(marco, 1));
      case 'DEVUELVE': {
        const resultado = this.saca();
        this.cierra(marco.base);
        pila.length = marco.base - 1;
        this.marcos.pop();
        return this.mete(resultado);
      }
      // endregion
      case 'NATIVA': {
        const cual = NATIVAS[this.lee(marco, 1)] ?? '';
        const cuantos = this.lee(marco, 1);
        return this.mete(this.nativa(cual, pila.splice(-cuantos)));
      }
      case 'SACA':
        pila.pop();
        return;
    }
  }

  // region: entra
  /** Abre un marco para la función que está debajo de los argumentos. */
  entra(argumentos: number): void {
    const { pila } = this;
    const base = pila.length - argumentos;
    const funcion = pila[base - 1];
    if (esNativa(funcion)) {
      const valores = pila.splice(base - 1).slice(1);
      return this.mete(this.nativa(funcion.nativa, valores));
    }
    this.gasta(1);
    this.marcos.push({ funcion: clausura(funcion), donde: 0, base });
  }
  // endregion

  salta(marco: Marco, salta: boolean): void {
    const distancia = this.lee(marco);
    if (salta) marco.donde += distancia;
  }

  // region: abre-y-cierra
  /** La celda de una variable de la pila. Solo hay una por variable. */
  abre(lugar: number): Celda {
    const estaba = this.abiertas.find((celda) => celda.lugar === lugar);
    if (estaba !== undefined) return estaba;
    const nueva = { lugar, valor: null };
    this.abiertas.push(nueva);
    return nueva;
  }

  /** Muda a sus celdas las variables que hay desde `lugar`. */
  cierra(lugar: number): void {
    this.abiertas = this.abiertas.filter((celda) => {
      if (celda.lugar === null || celda.lugar < lugar) return true;
      celda.valor = this.pila[celda.lugar] ?? null;
      celda.lugar = null;
      return false;
    });
  }
  // endregion
  celda(marco: Marco): Celda {
    return hay(marco.funcion.capturas[this.lee(marco)]);
  }

  // region: con-enteros
  conEnteros(cuenta: (a: bigint, b: bigint) => bigint): void {
    const b = ent(this.saca());
    const a = ent(this.saca());
    this.mete(this.siCabe(cuenta(a, b)));
  }
  // endregion
  conReales(cuenta: (a: number, b: number) => number): void {
    const b = Number(this.saca());
    const a = Number(this.saca());
    this.mete(cuenta(a, b));
  }
  compara(cuenta: (a: Comparable, b: Comparable) => boolean): void {
    const b = comparable(this.saca());
    const a = comparable(this.saca());
    this.mete(cuenta(a, b));
  }
  siCabe(n: bigint): bigint {
    if (n >= 2n ** 63n || n < -(2n ** 63n)) this.falla('desbordamiento');
    return n;
  }
  divisor(n: bigint): bigint {
    return n === 0n ? this.falla('division-por-cero') : n;
  }
  gasta(unidades: number): void {
    const quedan = 1_000_000 - this.gastado;
    this.gastado += Math.min(unidades, quedan);
    if (unidades > quedan) this.falla('presupuesto-agotado');
  }
  falla(clase: string): never {
    throw new Fallo(clase, this.sitio);
  }

  /** Lo que hace cada función que ya viene puesta. */
  nativa(cual: string, [a = null, b = null]: Valor[]): Valor {
    switch (cual) {
      case 'escribe':
        this.gasta(coste(bytesDe(String(a))));
        this.escribe(String(a));
        return null;
      case 'raiz':
        return Math.sqrt(Number(a));
      case 'suelo':
        return Math.floor(Number(a));
      case 'num':
        return Number(a);
      case 'ent': {
        const entero = Math.trunc(Number(a));
        const cabe = entero >= -(2 ** 63) && entero < 2 ** 63;
        return cabe ? BigInt(entero) : this.falla('conversion-invalida');
      }
      case 'texto_b':
        return a === true ? 'cierto' : 'falso';
      case 'texto_n':
        return comoTexto(Number(a));
      case 'texto_e':
      case 'texto_t':
        return String(a);
      case 'abs_e':
        return ent(a) < 0n ? this.siCabe(-ent(a)) : a;
      case 'abs_n':
        return Math.abs(Number(a));
      case 'min_e':
        return ent(a) < ent(b) ? a : b;
      case 'max_e':
        return ent(a) > ent(b) ? a : b;
      case 'min_n':
        return Math.min(Number(a), Number(b));
      default:
        return Math.max(Number(a), Number(b));
    }
  }
}

type Comparable = bigint | number | boolean;
function comparable(valor: Valor): Comparable {
  if (valor === null || typeof valor === 'object') throw new Error('¿?');
  return typeof valor === 'string' ? false : valor;
}
function ent(valor: Valor): bigint {
  if (typeof valor !== 'bigint') throw new Error('no es un Ent');
  return valor;
}
function campos(valor: Valor | undefined): Valor[] {
  if (!Array.isArray(valor)) throw new Error('no es una estructura');
  return valor;
}
function hay<T>(cosa: T | undefined): T {
  if (cosa === undefined) throw new Error('no está');
  return cosa;
}
const esNativa = (valor: Valor | undefined) =>
  typeof valor === 'object' && valor !== null && 'nativa' in valor;
const esTrozo = (valor: unknown): valor is Trozo =>
  typeof valor === 'object' && valor !== null && 'bytes' in valor;
function clausura(valor: Valor | undefined): Clausura {
  if (typeof valor === 'object' && valor !== null && 'trozo' in valor)
    return valor;
  throw new Error('no es una función');
}

const bytesDe = (texto: string): number => Buffer.byteLength(texto);
const coste = (bytes: number): number => Math.floor(bytes / 64);
function comoTexto(valor: number): string {
  if (Number.isNaN(valor)) return 'nan';
  if (Number.isFinite(valor)) return String(valor);
  return valor > 0 ? 'inf' : '-inf';
}
