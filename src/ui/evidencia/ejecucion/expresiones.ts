/**
 * De dónde sale un valor: lee la línea que se acaba de ejecutar y calcula con lo que había en la memoria.
 *
 * El depurador dice qué ha cambiado, pero no por qué. Para llevar el valor desde donde estaba hasta donde
 * ha ido hay que entender la línea, y aquí se entiende lo justo: nombres, campos, índices, punteros,
 * números y las operaciones de siempre. Lo que no se entiende (una llamada, una conversión rara) vale
 * «no se sabe», y entonces el visor no afirma nada. Y lo que se entiende se comprueba: solo se da por
 * bueno el origen que, calculado, da exactamente el valor que el depurador vio después.
 */
import type { DatoEnMemoria } from '#dominio/evidencia/evidencia.ts';
import { destinoDe, esTexto, mismoSitio } from './memoria.ts';
import type { Memoria } from './memoria.ts';
import { ASIGNACIONES } from './reparto.ts';

export interface Simbolo {
  readonly clase: 'nombre' | 'numero' | 'caracter' | 'texto' | 'signo';
  readonly texto: string;
  /** Posición en la línea, como en `slice`. */
  readonly desde: number;
  readonly hasta: number;
}

const FORMAS: readonly (readonly [Simbolo['clase'], RegExp])[] = [
  ['texto', /"(?:[^"\\]|\\.)*"/uy],
  ['caracter', /'(?:[^'\\]|\\.)+'/uy],
  ['numero', /0[xX][\da-fA-F]+[uUlL]*|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[uUlLfF]*/uy],
  ['nombre', /[\p{L}_$][\p{L}\p{N}_$]*/uy],
  ['signo', /->|\+\+|--|<<=|>>=|<<|>>|[-+*/%&|^=!<>]=|&&|\|\||::|=>|[-+*/%&|^=!<>()[\]{}.,;:?~]/uy],
];

/** Los símbolos de una línea de código, sin comentarios. Lo que no reconoce, se salta. */
export function trocear(linea: string): readonly Simbolo[] {
  const simbolos: Simbolo[] = [];
  let lugar = 0;
  while (lugar < linea.length) {
    if (linea.startsWith('//', lugar)) break;
    if (linea.startsWith('/*', lugar)) {
      const cierre = linea.indexOf('*/', lugar + 2);
      if (cierre < 0) break;
      lugar = cierre + 2;
      continue;
    }
    let casado = false;
    for (const [clase, forma] of FORMAS) {
      forma.lastIndex = lugar;
      const texto = forma.exec(linea)?.[0];
      if (texto === undefined) continue;
      simbolos.push({ clase, texto, desde: lugar, hasta: lugar + texto.length });
      lugar += texto.length;
      casado = true;
      break;
    }
    if (!casado) lugar++;
  }
  return simbolos;
}

/** Lo que vale una expresión, o un valor suelto, para poder compararlo con lo que hay en la memoria. */
export type Valor =
  /** Con `real`, dividir no redondea. Uno `natural` (`unsigned`, `size_t`) no baja de cero: da la vuelta. */
  | { readonly clase: 'numero'; readonly numero: number; readonly real?: true; readonly natural?: true }
  /** `null` es el puntero nulo; si no, la letra de su dirección y lo que señala, cuando se sabe. */
  | { readonly clase: 'puntero'; readonly apuntaA: string | null; readonly letra: string | null };

/** Un trozo de la línea o un dato de la memoria que ha intervenido en el cálculo. */
export type Fuente =
  | { readonly clase: 'literal'; readonly texto: string; readonly desde: number; readonly hasta: number }
  /** Con `camino`, solo ha servido para llegar a otro: el puntero que se sigue, el índice. */
  | { readonly clase: 'dato'; readonly id: string; readonly camino: boolean }
  /** Lo que ha dejado en su registro la función que acaba de volver. */
  | { readonly clase: 'devuelto' };

export interface Resultado {
  readonly valor: Valor;
  readonly fuentes: readonly Fuente[];
  /** Es la dirección de algo, no lo que guarda: `&x`. */
  readonly direccion?: true;
}

const REAL = /\b(?:float|double|f32|f64)\b/u;
const NATURAL = /\b(?:unsigned|size_t|u?intptr_t|uint\w*_t)\b/u;
const NULOS = new Set(['NULL', 'nullptr', 'null', 'None', 'nil']);
const LOGICOS: Readonly<Record<string, number>> = { true: 1, false: 0, True: 1, False: 0 };
const ESCAPES: Readonly<Record<string, number>> = { n: 10, t: 9, r: 13, '0': 0, '\\': 92, "'": 39, '"': 34 };

function numeroDe(texto: string): number | null {
  // En C, 010 es ocho.
  if (/^0\d/u.test(texto) && !/[.eE]/u.test(texto)) return null;
  const limpio = /^0[xX]/u.test(texto) ? texto.replace(/[uUlL]+$/u, '') : texto.replace(/[uUlLfF]+$/u, '');
  const numero = Number(limpio);
  return Number.isFinite(numero) && limpio !== '' ? numero : null;
}

function caracterDe(texto: string): number | null {
  const dentro = texto.slice(1, -1);
  if (dentro.startsWith('\\')) return ESCAPES[dentro.slice(1)] ?? null;
  const punto = dentro.codePointAt(0);
  return punto !== undefined && String.fromCodePoint(punto) === dentro ? punto : null;
}

function cifra(numero: number, real: boolean, natural = false): Valor {
  if (real) return { clase: 'numero', numero, real };
  return natural ? { clase: 'numero', numero, natural } : { clase: 'numero', numero };
}

/** Lo que vale un dato grabado: «65 'A'» es 65, «true» es 1, «‹B›» es una dirección. */
export function valorDeDato({
  valor,
  apuntaA,
  tipo = '',
}: Pick<DatoEnMemoria, 'valor' | 'apuntaA'> & { readonly tipo?: string }): Valor | null {
  if (apuntaA !== null || valor.startsWith('‹')) {
    return { clase: 'puntero', apuntaA, letra: valor.startsWith('‹') ? valor : null };
  }
  if (NULOS.has(valor)) return { clase: 'puntero', apuntaA: null, letra: null };
  const logico = LOGICOS[valor];
  if (logico !== undefined) return { clase: 'numero', numero: logico };
  const numero = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?(?=$| ')/iu.exec(valor)?.[0];
  if (numero === undefined) return null;
  return cifra(Number(numero), /[.e]/iu.test(numero) || REAL.test(tipo), NATURAL.test(tipo));
}

export function esNulo(valor: Valor): boolean {
  return valor.clase === 'puntero' && valor.apuntaA === null && valor.letra === null;
}

/** Si los dos dicen lo mismo en esa memoria. Ante la duda, no. */
export function mismoValor(memoria: Memoria, uno: Valor, otro: Valor): boolean {
  if (uno.clase === 'numero' && otro.clase === 'numero') return uno.numero === otro.numero;
  if (uno.clase === 'puntero' && otro.clase === 'puntero') {
    if (uno.letra !== null && otro.letra !== null) return uno.letra === otro.letra;
    if (uno.apuntaA === null || otro.apuntaA === null) return esNulo(uno) && esNulo(otro);
    return mismoSitio(memoria, uno.apuntaA, otro.apuntaA);
  }
  // Un 0 escrito en el código es también el puntero nulo.
  const [numero, puntero] = uno.clase === 'numero' ? [uno, otro] : [otro, uno];
  return numero.clase === 'numero' && numero.numero === 0 && esNulo(puntero);
}

/** Un sitio de la memoria al que se ha llegado por su nombre: `cabeza->siguiente`, `v[j - 1]`, `*a`. */
interface Sitio {
  readonly id: string;
  readonly fuentes: readonly Fuente[];
}

type Parcial =
  | ({ readonly clase: 'sitio' } & Sitio)
  | ({ readonly clase: 'valor' } & Resultado)
  | { readonly clase: 'nada' };

const NADA: Parcial = { clase: 'nada' };
/** Lo que llevan dentro no se hace: solo se mira de qué tipo es. */
const SIN_HACER = new Set(['sizeof', 'alignof', 'decltype']);
const PRECEDENCIA: Readonly<Record<string, number>> = {
  '||': 1,
  '&&': 2,
  '==': 6,
  '!=': 6,
  '<': 7,
  '>': 7,
  '<=': 7,
  '>=': 7,
  '|': 3,
  '^': 4,
  '&': 5,
  '<<': 8,
  '>>': 8,
  '+': 9,
  '-': 9,
  '*': 10,
  '/': 10,
  '%': 10,
};

function operar(signo: string, a: number, b: number, real: boolean): number | null {
  const enteros = !real && Number.isInteger(a) && Number.isInteger(b);
  switch (signo) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      if (b === 0) return null;
      return enteros ? Math.trunc(a / b) : a / b;
    case '%':
      return b === 0 || !enteros ? null : a % b;
    case '<<':
      return enteros && b >= 0 && b < 31 ? a * 2 ** b : null;
    case '>>':
      return enteros && b >= 0 && b < 31 ? Math.floor(a / 2 ** b) : null;
    case '&':
    case '|':
    case '^': {
      if (!enteros || a < 0 || b < 0 || a > 0x7fffffff || b > 0x7fffffff) return null;
      return signo === '&' ? a & b : signo === '|' ? a | b : a ^ b;
    }
    default:
      return null;
  }
}

/** Una cuenta con dos valores, o `null` si el lenguaje no la haría como aquí. */
function calcular(signo: string, a: Valor, b: Valor): Valor | null {
  if (a.clase !== 'numero' || b.clase !== 'numero') return null;
  const real = a.real === true || b.real === true;
  const natural = !real && (a.natural === true || b.natural === true);
  const numero = operar(signo, a.numero, b.numero, real);
  if (numero === null || (!real && !Number.isSafeInteger(numero))) return null;
  return natural && Math.min(a.numero, b.numero, numero) < 0 ? null : cifra(numero, real, natural);
}

/** Una comparación, o `null` si el signo es otra cosa o no se puede decidir. */
function comparar(memoria: Memoria, signo: string, a: Valor, b: Valor): boolean | null {
  if (signo === '==' || signo === '!=') {
    const comparables = a.clase === 'numero' || b.clase === 'numero' || esNulo(a) || esNulo(b);
    const iguales = mismoValor(memoria, a, b);
    // Dos direcciones que no se reconocen como la misma podrían serlo.
    return iguales || comparables ? iguales === (signo === '==') : null;
  }
  if (a.clase !== 'numero' || b.clase !== 'numero') return null;
  // -1 no es menor que un `unsigned`: se convierte en uno enorme.
  const natural = a.natural === true || b.natural === true;
  if (natural && Math.min(a.numero, b.numero) < 0) return null;
  switch (signo) {
    case '<':
      return a.numero < b.numero;
    case '>':
      return a.numero > b.numero;
    case '<=':
      return a.numero <= b.numero;
    case '>=':
      return a.numero >= b.numero;
    default:
      return null;
  }
}

export function deCamino(fuentes: readonly Fuente[]): readonly Fuente[] {
  return fuentes.flatMap((fuente) => (fuente.clase === 'dato' ? [{ ...fuente, camino: true }] : []));
}

/** Busca los nombres como lo hace el compilador: primero en la función en curso, luego en lo global. */
export interface Ambito {
  readonly memoria: Memoria;
  /** El marco cuyas variables se ven. */
  readonly marco: string;
  /** Lo que ha devuelto la función a la que llama esta línea, si acaba de volver y no hay duda de cuál es. */
  readonly devuelto?: { readonly funcion: string; readonly valor: Valor } | null;
}

/** Una lambda usa lo que ha capturado como si fuera suyo, y a veces es la variable de fuera y otras una copia. */
const CAPTURADO = '__closure';

function porNombre({ memoria, marco }: Ambito, nombre: string): DatoEnMemoria | null {
  const contenedor = memoria.contenedores.get(marco);
  const locales = contenedor?.clase === 'marco' ? contenedor.marco.datos : [];
  // Si dos se llaman igual, se ve la de dentro: la que se declaró después.
  const local = locales.findLast((dato) => dato.nombre === nombre);
  if (local !== undefined) return local;
  if (locales.some((dato) => dato.nombre === CAPTURADO)) return null;
  // Las `static` de cada función están todas juntas: si dos se llaman igual, no se sabe cuál es.
  const globales = memoria.instante.regiones.flatMap(({ datos }) =>
    datos.filter((dato) => dato.nombre === nombre),
  );
  return globales.length === 1 ? (globales[0] ?? null) : null;
}

/** Quien hace de verdad lo que dice una expresión, en vez de solo calcular lo que vale. */
export interface Mano {
  escribir(id: string, resultado: Resultado): void;
  /** Lo que devuelve una función, o `null` si no se sabe. `lugar` es el de su nombre en la expresión. */
  llamar(funcion: string, argumentos: readonly (Resultado | null)[], lugar: number): Resultado | null;
}

/** La expresión hace algo que aquí no se sabe hacer, o que C deja sin definir. */
export class NoSeSabe extends Error {}

/** Lo leído y lo escrito sin que C diga qué va antes. */
interface SinOrden {
  readonly leidos: ReadonlyMap<string, number>;
  readonly escritos: ReadonlySet<string>;
}
const NINGUNO: SinOrden = { leidos: new Map(), escritos: new Set() };

const esCierto = (valor: Valor): boolean => (valor.clase === 'numero' ? valor.numero !== 0 : !esNulo(valor));

const UNO: Resultado = { valor: { clase: 'numero', numero: 1 }, fuentes: [] };

class Lector {
  readonly #simbolos: readonly Simbolo[];
  readonly #ambito: Ambito;
  readonly #mano: Mano | undefined;
  /** Dentro de lo que no se llega a hacer: la rama de un `?` que no toca, lo que un `&&` se salta. */
  #saltado = 0;
  #sinOrden = NINGUNO;
  /** Los datos que ha habido que mirar y cuántas veces, y los nombres que no ha encontrado. */
  readonly leidos = new Map<string, number>();
  readonly desconocidos = new Set<string>();
  #lugar = 0;

  constructor(simbolos: readonly Simbolo[], ambito: Ambito, mano?: Mano) {
    this.#simbolos = simbolos;
    this.#ambito = ambito;
    this.#mano = mano;
  }

  /** Lo que se lee ahora se hace. */
  get #enMarcha(): boolean {
    return this.#mano !== undefined && this.#saltado === 0;
  }

  get acabado(): boolean {
    return this.#lugar >= this.#simbolos.length;
  }

  #mirar(): Simbolo | undefined {
    return this.#simbolos[this.#lugar];
  }

  #es(texto: string): boolean {
    const simbolo = this.#mirar();
    return simbolo?.clase === 'signo' && simbolo.texto === texto;
  }

  #tomar(texto: string): boolean {
    if (!this.#es(texto)) return false;
    this.#lugar++;
    return true;
  }

  /** El valor guardado en un sitio, con el sitio como fuente. */
  leer(parcial: Parcial): Resultado | null {
    if (parcial.clase === 'valor') return parcial;
    if (parcial.clase === 'nada') return null;
    const { memoria } = this.#ambito;
    const destino = destinoDe(memoria, parcial.id);
    const dato = destino === null ? undefined : memoria.fichas.get(destino.id)?.dato;
    if (dato === undefined) return null;
    // Un array se usa por su dirección, que no cambia: nadie lee lo que guarda.
    const porDireccion = dato.partes.length > 0 || (esTexto(dato) && destino?.id === parcial.id);
    if (!porDireccion && this.#saltado === 0) this.#apuntar(parcial.id);
    const fuentes: readonly Fuente[] = [...parcial.fuentes, { clase: 'dato', id: parcial.id, camino: false }];
    if (esTexto(dato)) {
      // Un carácter de un texto, o el texto entero, que se usa por su dirección.
      const byte = /\[(\d+)\]$/u.exec(parcial.id)?.[1];
      if (byte === undefined)
        return { valor: { clase: 'puntero', apuntaA: dato.id, letra: null }, fuentes: [] };
      const par = dato.representacion?.slice(Number(byte) * 2, Number(byte) * 2 + 2);
      const numero = par === undefined || par === '' ? Number.NaN : Number.parseInt(par, 16);
      return Number.isNaN(numero)
        ? null
        : { valor: { clase: 'numero', numero: numero > 127 ? numero - 256 : numero }, fuentes };
    }
    if (dato.partes.length > 0) {
      const primera = dato.partes[0];
      return primera?.nombre === '[0]'
        ? { valor: { clase: 'puntero', apuntaA: primera.id, letra: null }, fuentes: parcial.fuentes }
        : null;
    }
    const valor = dato.estado === 'sin-inicializar' ? null : valorDeDato(dato);
    return valor === null ? null : { valor, fuentes };
  }

  #apuntar(id: string): void {
    this.leidos.set(id, (this.leidos.get(id) ?? 0) + 1);
    if (this.#mano === undefined) return;
    const { leidos, escritos } = this.#sinOrden;
    if (escritos.has(id)) throw new NoSeSabe();
    this.#sinOrden = { leidos: new Map(leidos).set(id, (leidos.get(id) ?? 0) + 1), escritos };
  }

  /** Aquello a lo que apunta un puntero, `desplazados` elementos más allá. */
  #seguir(resultado: Resultado | null, desplazados = 0): Parcial {
    if (resultado?.valor.clase !== 'puntero') return NADA;
    const { apuntaA } = resultado.valor;
    const fuentes = deCamino(resultado.fuentes);
    if (apuntaA === null) return NADA;
    const { memoria } = this.#ambito;
    const destino = destinoDe(memoria, apuntaA);
    if (destino === null) return NADA;
    const contenedor = memoria.contenedores.get(destino.id);
    const raiz = contenedor?.clase === 'bloque' ? contenedor.bloque.contenido[0]?.id : undefined;
    const id = raiz ?? destino.id;
    const ficha = memoria.fichas.get(id);
    if (ficha === undefined) return NADA;
    if (esTexto(ficha.dato)) {
      return { clase: 'sitio', id: `${id}[${destino.byte + desplazados}]`, fuentes };
    }
    // Un puntero a un array señala su primer elemento; y desde un elemento se llega a sus vecinos.
    const primero = ficha.dato.partes[0];
    if (primero?.nombre === '[0]') {
      const elemento = ficha.dato.partes[desplazados];
      return elemento === undefined ? NADA : { clase: 'sitio', id: elemento.id, fuentes };
    }
    if (desplazados === 0) return { clase: 'sitio', id, fuentes };
    const indice = ficha.padre?.partes.findIndex((parte) => parte.id === id) ?? -1;
    const vecino = indice < 0 ? undefined : ficha.padre?.partes[indice + desplazados];
    return vecino?.nombre.startsWith('[') === true ? { clase: 'sitio', id: vecino.id, fuentes } : NADA;
  }

  #campo(parcial: Parcial, nombre: string): Parcial {
    if (parcial.clase !== 'sitio') return NADA;
    const parte = this.#ambito.memoria.fichas
      .get(parcial.id)
      ?.dato.partes.find((candidata) => candidata.nombre === nombre);
    return parte === undefined ? NADA : { clase: 'sitio', id: parte.id, fuentes: parcial.fuentes };
  }

  #indice(parcial: Parcial, indice: Resultado | null): Parcial {
    if (indice?.valor.clase !== 'numero' || !Number.isInteger(indice.valor.numero)) return NADA;
    const sitio = this.#seguir(this.leer(parcial), indice.valor.numero);
    return sitio.clase === 'sitio'
      ? { ...sitio, fuentes: [...sitio.fuentes, ...deCamino(indice.fuentes)] }
      : NADA;
  }

  /** Salta una lista de argumentos ya abierta, sin mirar lo que hay dentro. */
  #saltar(): void {
    let abiertos = 1;
    while (!this.acabado && abiertos > 0) {
      const texto = this.#simbolos[this.#lugar++]?.texto;
      if (texto === '(' || texto === '[' || texto === '{') abiertos++;
      if (texto === ')' || texto === ']' || texto === '}') abiertos--;
    }
  }

  #primario(): Parcial {
    const simbolo = this.#mirar();
    if (simbolo === undefined) return NADA;
    this.#lugar++;
    const { clase, texto, desde, hasta } = simbolo;
    if (clase === 'numero' || clase === 'caracter') {
      const numero = clase === 'numero' ? numeroDe(texto) : caracterDe(texto);
      if (numero === null) return NADA;
      return {
        clase: 'valor',
        valor: cifra(numero, clase === 'numero' && !/^0x/iu.test(texto) && /[.eEfF]/u.test(texto)),
        fuentes: [{ clase: 'literal', texto, desde, hasta }],
      };
    }
    if (clase === 'texto') {
      for (const region of this.#ambito.memoria.instante.regiones) {
        const constante = region.datos.find((dato) => dato.nombre === texto);
        if (constante !== undefined) return { clase: 'sitio', id: constante.id, fuentes: [] };
      }
      return NADA;
    }
    if (clase === 'signo') {
      if (texto === '(') {
        const dentro = this.expresion(0);
        if (this.#tomar(')')) return dentro;
        this.#saltar();
        return NADA;
      }
      return NADA;
    }
    if (NULOS.has(texto)) {
      return {
        clase: 'valor',
        valor: { clase: 'puntero', apuntaA: null, letra: null },
        fuentes: [{ clase: 'literal', texto, desde, hasta }],
      };
    }
    const logico = LOGICOS[texto];
    if (logico !== undefined) {
      return {
        clase: 'valor',
        valor: { clase: 'numero', numero: logico },
        fuentes: [{ clase: 'literal', texto, desde, hasta }],
      };
    }
    if (this.#es('(')) return this.#llamada(texto);
    const dato = porNombre(this.#ambito, texto);
    const objeto = porNombre(this.#ambito, 'this');
    if (objeto !== null && dato?.id !== objeto.id && (dato === null || this.#esGlobal(dato))) {
      // Dentro de un método, un campo del objeto tapa a lo global que se llame igual.
      return this.#campo(this.#seguir(this.leer({ clase: 'sitio', id: objeto.id, fuentes: [] })), texto);
    }
    if (dato === null) this.desconocidos.add(texto);
    return dato === null ? NADA : { clase: 'sitio', id: dato.id, fuentes: [] };
  }

  #esGlobal({ id }: DatoEnMemoria): boolean {
    return this.#ambito.memoria.fichas.get(id)?.contenedor.clase === 'region';
  }

  /** Salta los argumentos de una llamada. Vale lo que ha devuelto, si es la que acaba de volver. */
  #llamada(funcion: string): Parcial {
    const lugar = this.#lugar - 1;
    this.#lugar++;
    if (this.#mano !== undefined && this.#enMarcha && !SIN_HACER.has(funcion)) {
      const argumentos: (Resultado | null)[] = [];
      while (!this.#tomar(')')) {
        argumentos.push(this.leer(this.expresion(0)));
        if (!this.#tomar(',') && !this.#es(')')) throw new NoSeSabe();
      }
      const resultado = this.#mano.llamar(funcion, argumentos, lugar);
      return resultado === null ? NADA : { clase: 'valor', ...resultado };
    }
    this.#saltar();
    if (this.#mano !== undefined) return NADA;
    const { devuelto } = this.#ambito;
    return devuelto?.funcion === funcion
      ? { clase: 'valor', valor: devuelto.valor, fuentes: [{ clase: 'devuelto' }] }
      : NADA;
  }

  #sufijos(partida: Parcial): Parcial {
    let actual = partida;
    for (;;) {
      if (this.#tomar('[')) {
        const indice = this.leer(this.expresion(0));
        if (!this.#tomar(']')) return NADA;
        actual = this.#indice(actual, indice);
      } else if (this.#es('.') || this.#es('->')) {
        const flecha = this.#es('->');
        this.#lugar++;
        const nombre = this.#mirar();
        if (nombre?.clase !== 'nombre') return NADA;
        this.#lugar++;
        if (this.#es('(')) {
          if (this.#enMarcha) throw new NoSeSabe();
          actual = this.#llamada(nombre.texto);
          continue;
        }
        actual = this.#campo(flecha ? this.#seguir(this.leer(actual)) : actual, nombre.texto);
      } else if (this.#es('(')) {
        if (this.#enMarcha) throw new NoSeSabe();
        this.#lugar++;
        this.#saltar();
        actual = NADA;
      } else if (this.#es('++') || this.#es('--')) {
        const signo = this.#es('++') ? '+' : '-';
        this.#lugar++;
        if (this.#enMarcha) actual = this.#contar(actual, signo).antes;
      } else {
        return actual;
      }
    }
  }

  #unario(): Parcial {
    if (this.#mano !== undefined) {
      if (this.#tomar('!')) {
        const negado = this.leer(this.#unario());
        if (negado === null) return NADA;
        return {
          clase: 'valor',
          valor: cifra(esCierto(negado.valor) ? 0 : 1, false),
          fuentes: negado.fuentes,
        };
      }
      const signo = this.#tomar('++') ? '+' : this.#tomar('--') ? '-' : null;
      if (signo !== null) {
        const sitio = this.#unario();
        return this.#enMarcha ? this.#contar(sitio, signo).despues : NADA;
      }
    }
    if (this.#tomar('*')) return this.#seguir(this.leer(this.#unario()));
    if (this.#tomar('&')) {
      const sitio = this.#unario();
      if (sitio.clase !== 'sitio') return NADA;
      return {
        clase: 'valor',
        valor: { clase: 'puntero', apuntaA: sitio.id, letra: null },
        fuentes: sitio.fuentes,
        direccion: true,
      };
    }
    const signo = this.#tomar('-') ? -1 : this.#tomar('+') ? 1 : 0;
    if (signo !== 0) {
      const numero = this.leer(this.#unario());
      if (numero?.valor.clase !== 'numero') return NADA;
      return {
        clase: 'valor',
        valor: { ...numero.valor, numero: signo * numero.valor.numero },
        fuentes: numero.fuentes,
      };
    }
    return this.#sufijos(this.#primario());
  }

  // — Hacer, además de calcular ———————————————————————————————————————————————————————————

  /** Guarda en un sitio. Si alguien lo ha leído o escrito sin que haya un orden, C no dice qué pasa. */
  #guardar(id: string, resultado: Resultado, choca: boolean): Parcial {
    const { leidos, escritos } = this.#sinOrden;
    if (choca || escritos.has(id)) throw new NoSeSabe();
    this.#sinOrden = { leidos, escritos: new Set(escritos).add(id) };
    this.#mano?.escribir(id, resultado);
    return { clase: 'valor', ...resultado };
  }

  /** `x++` y `++x`: lo que valía y lo que vale. El 1 no está escrito: sale solo de `x`. */
  #contar(sitio: Parcial, signo: string): { readonly antes: Parcial; readonly despues: Parcial } {
    const habia = this.leer(sitio);
    const total = this.leer(this.#combinar(signo, habia, UNO));
    if (sitio.clase !== 'sitio' || habia === null || total === null) throw new NoSeSabe();
    const choca = (this.#sinOrden.leidos.get(sitio.id) ?? 0) > 1;
    const despues = this.#guardar(sitio.id, { valor: total.valor, fuentes: habia.fuentes }, choca);
    return { antes: { clase: 'valor', ...habia }, despues };
  }

  /** `x = …`, `x += …`. `previas` es lo que ya se había leído fuera de esta asignación. */
  #asignar(sitio: Parcial, previas: SinOrden): Parcial {
    const signo = this.#mirar()?.texto ?? '';
    this.#lugar++;
    const derecha = this.leer(this.expresion(0));
    if (!this.#enMarcha) return NADA;
    const valor =
      signo === '=' ? derecha : this.leer(this.#combinar(signo.slice(0, -1), this.leer(sitio), derecha));
    if (sitio.clase !== 'sitio' || valor === null) throw new NoSeSabe();
    return this.#guardar(sitio.id, valor, previas.leidos.has(sitio.id));
  }

  /** Hace lo de la derecha sabiendo que lo de la izquierda ya está hecho: entre las dos sí hay un orden. */
  #despuesDe(previas: SinOrden, hacer: () => Resultado | null): Parcial {
    const hecho = this.#sinOrden;
    this.#sinOrden = previas;
    const resultado = hacer();
    const { leidos, escritos } = this.#sinOrden;
    this.#sinOrden = {
      leidos: new Map([...hecho.leidos, ...leidos]),
      escritos: new Set([...hecho.escritos, ...escritos]),
    };
    return resultado === null ? NADA : { clase: 'valor', ...resultado };
  }

  #saltandoSi(salta: boolean, hacer: () => Parcial): Resultado | null {
    this.#saltado += salta ? 1 : 0;
    const resultado = this.leer(hacer());
    this.#saltado -= salta ? 1 : 0;
    return resultado;
  }

  /** `a && b` y `a || b`: si `a` ya decide, `b` no se hace. */
  #perezosa(signo: string, a: Resultado | null, precedencia: number, previas: SinOrden): Parcial {
    if (this.#enMarcha && a === null) throw new NoSeSabe();
    const basta = a !== null && esCierto(a.valor) === (signo === '||');
    const derecha = this.#despuesDe(previas, () =>
      this.#saltandoSi(basta, () => this.#operaciones(precedencia + 1)),
    );
    if (a === null) return NADA;
    if (basta) return { clase: 'valor', valor: cifra(esCierto(a.valor) ? 1 : 0, false), fuentes: a.fuentes };
    const b = this.leer(derecha);
    if (b === null) return NADA;
    return {
      clase: 'valor',
      valor: cifra(esCierto(b.valor) ? 1 : 0, false),
      fuentes: [...a.fuentes, ...b.fuentes],
    };
  }

  #elegir(condicion: Resultado | null, previas: SinOrden): Parcial {
    if (this.#enMarcha && condicion === null) throw new NoSeSabe();
    const cumple = condicion !== null && esCierto(condicion.valor);
    return this.#despuesDe(previas, () => {
      const si = this.#saltandoSi(!cumple, () => this.expresion(0));
      if (!this.#tomar(':')) throw new NoSeSabe();
      const no = this.#saltandoSi(cumple, () => this.expresion(0));
      return cumple ? si : no;
    });
  }

  /** Con precedencia 0, también `condición ? esto : lo otro`. */
  expresion(minima: number): Parcial {
    const previas = this.#sinOrden;
    const izquierda = this.#operaciones(minima);
    const siguiente = this.#mirar();
    if (this.#mano !== undefined && siguiente?.clase === 'signo' && ASIGNACIONES.has(siguiente.texto)) {
      return this.#asignar(izquierda, previas);
    }
    if (minima > 0 || !this.#tomar('?')) return izquierda;
    const condicion = this.leer(izquierda);
    if (this.#mano !== undefined) return this.#elegir(condicion, previas);
    const si = this.expresion(0);
    if (!this.#tomar(':')) return NADA;
    const no = this.expresion(0);
    if (condicion?.valor.clase !== 'numero') return NADA;
    return condicion.valor.numero !== 0 ? si : no;
  }

  #operaciones(minima: number): Parcial {
    const previas = this.#sinOrden;
    let izquierda = this.#unario();
    for (;;) {
      const simbolo = this.#mirar();
      const precedencia = simbolo?.clase === 'signo' ? PRECEDENCIA[simbolo.texto] : undefined;
      if (simbolo === undefined || precedencia === undefined || precedencia < minima) return izquierda;
      this.#lugar++;
      if (this.#mano !== undefined && (simbolo.texto === '&&' || simbolo.texto === '||')) {
        izquierda = this.#perezosa(simbolo.texto, this.leer(izquierda), precedencia, previas);
        continue;
      }
      const derecha = this.leer(this.#operaciones(precedencia + 1));
      izquierda = this.#combinar(simbolo.texto, this.leer(izquierda), derecha);
    }
  }

  #combinar(signo: string, a: Resultado | null, b: Resultado | null): Parcial {
    if (a === null || b === null) return NADA;
    const fuentes = [...a.fuentes, ...b.fuentes];
    if (signo === '&&' || signo === '||') {
      if (a.valor.clase !== 'numero' || b.valor.clase !== 'numero') return NADA;
      const [primero, segundo] = [a.valor.numero !== 0, b.valor.numero !== 0];
      // Si lo de la izquierda ya decide, lo de la derecha no se llega a mirar.
      const basta = primero === (signo === '||');
      const vale = signo === '&&' ? primero && segundo : primero || segundo;
      return { clase: 'valor', valor: cifra(vale ? 1 : 0, false), fuentes: basta ? a.fuentes : fuentes };
    }
    const logico = comparar(this.#ambito.memoria, signo, a.valor, b.valor);
    if (logico !== null) {
      return { clase: 'valor', valor: { clase: 'numero', numero: logico ? 1 : 0 }, fuentes };
    }
    if (a.valor.clase === 'numero' && b.valor.clase === 'numero') {
      const valor = calcular(signo, a.valor, b.valor);
      return valor === null ? NADA : { clase: 'valor', valor, fuentes };
    }
    if (a.valor.clase === 'puntero' && b.valor.clase === 'numero' && (signo === '+' || signo === '-')) {
      const sitio = this.#seguir(a, signo === '+' ? b.valor.numero : -b.valor.numero);
      if (sitio.clase !== 'sitio') return NADA;
      return { clase: 'valor', valor: { clase: 'puntero', apuntaA: sitio.id, letra: null }, fuentes };
    }
    return NADA;
  }

  /** El sitio que nombra una expresión entera, para saber qué se está escribiendo. */
  sitio(): string | null {
    const parcial = this.expresion(0);
    return parcial.clase === 'sitio' && this.acabado ? parcial.id : null;
  }

  /** Lo que vale una expresión entera, o `null` si algo no se entiende o sobra. */
  valor(): Resultado | null {
    const parcial = this.expresion(0);
    return this.acabado ? this.leer(parcial) : null;
  }
}

export interface Lectura {
  readonly resultado: Resultado | null;
  /** Lo que se ha mirado para calcularlo y cuántas veces, también si no se ha podido acabar. */
  readonly leidos: ReadonlyMap<string, number>;
  /** Nombres que en esa memoria no son de nadie. */
  readonly desconocidos: ReadonlySet<string>;
}

export function leerExpresion(simbolos: readonly Simbolo[], ambito: Ambito): Lectura {
  const lector = new Lector(simbolos, ambito);
  const resultado = simbolos.length === 0 ? null : lector.valor();
  return { resultado, leidos: lector.leidos, desconocidos: lector.desconocidos };
}

/**
 * Hace una expresión entera: escribe donde escribe y llama a lo que llama, en el orden de C. Si algo no se
 * entiende o C no lo define, lanza `NoSeSabe`.
 */
export function hacerExpresion(simbolos: readonly Simbolo[], ambito: Ambito, mano: Mano): Lectura {
  const lector = new Lector(simbolos, ambito, mano);
  const resultado = lector.valor();
  if (!lector.acabado) throw new NoSeSabe();
  return { resultado, leidos: lector.leidos, desconocidos: lector.desconocidos };
}

export function evaluarExpresion(simbolos: readonly Simbolo[], ambito: Ambito): Resultado | null {
  return leerExpresion(simbolos, ambito).resultado;
}

/** El sitio que nombra una expresión, y lo que ha habido que mirar para llegar a él. */
export function buscarSitio(
  simbolos: readonly Simbolo[],
  ambito: Ambito,
): { readonly id: string | null } & Pick<Lectura, 'leidos' | 'desconocidos'> {
  const lector = new Lector(simbolos, ambito);
  const id = simbolos.length === 0 ? null : lector.sitio();
  return { id, leidos: lector.leidos, desconocidos: lector.desconocidos };
}

export function sitioDe(simbolos: readonly Simbolo[], ambito: Ambito): string | null {
  return buscarSitio(simbolos, ambito).id;
}

/** Lo que calcula `x += y` con lo que había en `x`. */
export function componer(signo: string, antes: Valor, resultado: Valor): Valor | null {
  return calcular(signo, antes, resultado);
}
