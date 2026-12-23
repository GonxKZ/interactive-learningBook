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
import { destinoDe, esTexto, mismoSitio, naceEn } from './memoria.ts';
import type { Memoria } from './memoria.ts';
import {
  bytesDe,
  calcular,
  cambiarSigno,
  comparar,
  elegido,
  entero,
  esComparacion,
  mismoNumero,
  moldear,
  numeroDeDato,
  numeroLiteral,
} from './numeros.ts';
import type { Numero } from './numeros.ts';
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
  | Numero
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

const NULOS = new Set(['NULL', 'nullptr', 'null', 'None', 'nil']);
const LOGICOS: Readonly<Record<string, number>> = { true: 1, false: 0, True: 1, False: 0 };
const ESCAPES: Readonly<Record<string, number>> = { n: 10, t: 9, r: 13, '0': 0, '\\': 92, "'": 39, '"': 34 };

function caracterDe(texto: string): number | null {
  const dentro = texto.slice(1, -1);
  if (dentro.startsWith('\\')) return ESCAPES[dentro.slice(1)] ?? null;
  const punto = dentro.codePointAt(0);
  return punto !== undefined && String.fromCodePoint(punto) === dentro ? punto : null;
}

/** Lo que vale un dato grabado: «65 'A'» es 65, «true» es 1, «‹B›» es una dirección. */
export function valorDeDato(
  dato: Pick<DatoEnMemoria, 'valor' | 'apuntaA'> & Partial<Pick<DatoEnMemoria, 'tipo' | 'bytes'>>,
): Valor | null {
  const { valor, apuntaA } = dato;
  if (apuntaA !== null || valor.startsWith('‹')) {
    return { clase: 'puntero', apuntaA, letra: valor.startsWith('‹') ? valor : null };
  }
  if (NULOS.has(valor)) return { clase: 'puntero', apuntaA: null, letra: null };
  const logico = LOGICOS[valor];
  return logico === undefined ? numeroDeDato(dato) : entero(logico);
}

export function esNulo(valor: Valor): boolean {
  return valor.clase === 'puntero' && valor.apuntaA === null && valor.letra === null;
}

/** Si los dos dicen lo mismo en esa memoria. Ante la duda, no. */
export function mismoValor(memoria: Memoria, uno: Valor, otro: Valor): boolean {
  if (uno.clase === 'numero' && otro.clase === 'numero') return mismoNumero(uno, otro);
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
/** Las palabras con las que se escribe un tipo. Con ellas entre paréntesis, `(int)x` no es una cuenta. */
const DE_TIPO =
  /^(?:const|volatile|struct|unsigned|signed|void|_?[Bb]ool|int|char|short|long|float|double|\w+_t)$/u;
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

/** Una comparación, o `null` si no se puede decidir. */
function compararValores(memoria: Memoria, signo: string, a: Valor, b: Valor): boolean | null {
  if (a.clase === 'numero' && b.clase === 'numero') return comparar(signo, a, b);
  if (signo !== '==' && signo !== '!=') return null;
  const iguales = mismoValor(memoria, a, b);
  // Dos direcciones que no se reconocen como la misma podrían serlo.
  const comparables = a.clase === 'numero' || b.clase === 'numero' || esNulo(a) || esNulo(b);
  return iguales || comparables ? iguales === (signo === '==') : null;
}

export function deCamino(fuentes: readonly Fuente[]): readonly Fuente[] {
  return fuentes.flatMap((fuente) => (fuente.clase === 'dato' ? [{ ...fuente, camino: true }] : []));
}

/** Busca los nombres como lo hace el compilador: primero en la función en curso, luego en lo global. */
export interface Ambito {
  readonly memoria: Memoria;
  /** El marco cuyas variables se ven. */
  readonly marco: string;
  /** La línea en la que se está: lo que se declara más abajo aún no existe, aunque el depurador lo enseñe ya. */
  readonly linea?: number | null;
  /** Lo que ha devuelto la función a la que llama esta línea, si acaba de volver y no hay duda de cuál es. */
  readonly devuelto?: { readonly funcion: string; readonly valor: Valor } | null;
}

/** Una lambda usa lo que ha capturado como si fuera suyo, y a veces es la variable de fuera y otras una copia. */
const CAPTURADO = '__closure';

/** Las variables de la función que ya se pueden nombrar en esa línea. */
export function localesDe({ memoria, marco, linea }: Ambito): readonly DatoEnMemoria[] {
  const contenedor = memoria.contenedores.get(marco);
  const datos = contenedor?.clase === 'marco' ? contenedor.marco.datos : [];
  return datos.filter(({ id }) => (naceEn(id) ?? 0) <= (linea ?? Infinity));
}

function porNombre(ambito: Ambito, nombre: string): DatoEnMemoria | null {
  const { memoria } = ambito;
  const locales = localesDe(ambito);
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

const UNO: Resultado = { valor: entero(1), fuentes: [] };
/** Una referencia de C++: el depurador la ve como la dirección que es, y en el código es otro nombre para lo mismo. */
export const esReferencia = ({ tipo }: DatoEnMemoria): boolean => /&\s*$/u.test(tipo);
const esLista = ({ partes }: DatoEnMemoria): boolean => partes[0]?.nombre === '[0]';
/** Un puntero a una fila entera: al sumarle uno salta la fila, y aquí no se sigue. */
const A_UNA_FILA = /\(\*(?:\s*const)?\)\s*\[/u;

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

  /** Algo que no se entiende. Si había que hacerlo, no se sabe qué ha pasado: puede ser una macro que escribe. */
  #sinEntender(): Parcial {
    if (this.#enMarcha) throw new NoSeSabe();
    return NADA;
  }

  /** El sitio de un dato, o aquel al que se refiere si es una referencia. */
  #sitioDe(id: string, fuentes: readonly Fuente[]): Parcial {
    const sitio = { clase: 'sitio', id, fuentes } as const;
    const dato = this.#ambito.memoria.fichas.get(id)?.dato;
    return dato !== undefined && esReferencia(dato) ? this.#seguir(this.leer(sitio)) : sitio;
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
      return primera !== undefined && esLista(dato) && !esLista(primera) && !esTexto(primera)
        ? { valor: { clase: 'puntero', apuntaA: primera.id, letra: null }, fuentes: parcial.fuentes }
        : null;
    }
    const valor = dato.estado === 'sin-inicializar' || A_UNA_FILA.test(dato.tipo) ? null : valorDeDato(dato);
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
    return parte === undefined ? NADA : this.#sitioDe(parte.id, parcial.fuentes);
  }

  #indice(parcial: Parcial, indice: Resultado | null): Parcial {
    if (indice?.valor.clase !== 'numero' || !Number.isInteger(indice.valor.numero)) return NADA;
    const lista = parcial.clase === 'sitio' ? this.#ambito.memoria.fichas.get(parcial.id)?.dato : undefined;
    if (parcial.clase === 'sitio' && lista !== undefined && esLista(lista)) {
      const elemento = lista.partes[indice.valor.numero];
      const fuentes = [...parcial.fuentes, ...deCamino(indice.fuentes)];
      return elemento === undefined ? NADA : { clase: 'sitio', id: elemento.id, fuentes };
    }
    const sitio = this.#seguir(this.leer(parcial), indice.valor.numero);
    return sitio.clase === 'sitio'
      ? { ...sitio, fuentes: [...sitio.fuentes, ...deCamino(indice.fuentes)] }
      : NADA;
  }

  /** Un tipo entre paréntesis, si es lo que viene ahora. No avanza. */
  #tipoEntreParentesis(): { readonly tipo: string; readonly hasta: number } | null {
    if (!this.#es('(')) return null;
    const cierre = this.#simbolos.findIndex(({ texto }, lugar) => lugar > this.#lugar && texto === ')');
    const dentro = this.#simbolos.slice(this.#lugar + 1, Math.max(cierre, 0));
    const nombres = dentro.filter(({ clase }) => clase === 'nombre');
    const estrellas = dentro.slice(nombres.length);
    const esTipo =
      nombres.length > 0 &&
      estrellas.every(({ texto }) => texto === '*') &&
      (estrellas.length > 0 || nombres.every(({ texto }) => DE_TIPO.test(texto)));
    return esTipo ? { tipo: dentro.map(({ texto }) => texto).join(' '), hasta: cierre + 1 } : null;
  }

  /** `(tipo)x`. De un puntero que cambia de tipo no se sigue lo que señala. */
  #molde(): Parcial | null {
    const molde = this.#tipoEntreParentesis();
    if (molde === null) return null;
    const esNumero = bytesDe(molde.tipo) !== null && !molde.tipo.includes('*');
    // Sin nadie que lo haga, lo que no se entiende se deja sin leer.
    if (!esNumero && !this.#enMarcha) return null;
    this.#lugar = molde.hasta;
    const dentro = this.leer(this.#unario());
    if (!esNumero || dentro?.valor.clase !== 'numero') return NADA;
    const valor = moldear(dentro.valor, molde.tipo);
    return valor === null ? NADA : { clase: 'valor', valor, fuentes: dentro.fuentes };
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
      const caracter = clase === 'caracter' ? caracterDe(texto) : null;
      const valor = clase === 'numero' ? numeroLiteral(texto) : caracter === null ? null : entero(caracter);
      if (valor === null) return this.#sinEntender();
      return {
        clase: 'valor',
        valor,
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
      }
      return this.#sinEntender();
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
        valor: entero(logico),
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
    if (dato !== null) return this.#sitioDe(dato.id, []);
    this.desconocidos.add(texto);
    return this.#sinEntender();
  }

  #esGlobal({ id }: DatoEnMemoria): boolean {
    return this.#ambito.memoria.fichas.get(id)?.contenedor.clase === 'region';
  }

  /** Salta los argumentos de una llamada. Vale lo que ha devuelto, si es la que acaba de volver. */
  #llamada(funcion: string): Parcial {
    const lugar = this.#lugar - 1;
    const tipo = funcion === 'sizeof' ? this.#tipoEntreParentesis() : null;
    const ocupa = tipo === null ? null : tipo.tipo.includes('*') ? 8 : bytesDe(tipo.tipo);
    if (tipo !== null && ocupa !== null) {
      this.#lugar = tipo.hasta;
      const valor = { ...entero(ocupa), natural: true, largo: true } as const;
      return { clase: 'valor', valor, fuentes: [] };
    }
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
          valor: entero(esCierto(negado.valor) ? 0 : 1),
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
      const valor = signo === 1 ? numero.valor : cambiarSigno(numero.valor);
      return valor === null ? NADA : { clase: 'valor', valor, fuentes: numero.fuentes };
    }
    return this.#molde() ?? this.#sufijos(this.#primario());
  }

  // — Hacer, además de calcular ———————————————————————————————————————————————————————————

  /** Guarda en un sitio. Si alguien lo ha leído o escrito sin que haya un orden, C no dice qué pasa. */
  #guardar(id: string, resultado: Resultado, choca: boolean): Parcial {
    const { leidos, escritos } = this.#sinOrden;
    if (choca || escritos.has(id)) throw new NoSeSabe();
    this.#sinOrden = { leidos, escritos: new Set(escritos).add(id) };
    this.#mano?.escribir(id, resultado);
    // Una asignación vale lo que ha quedado guardado, con el tipo del sitio.
    const { memoria } = this.#ambito;
    const guardado = memoria.fichas.get(id)?.dato;
    const valor = guardado === undefined || esTexto(guardado) ? resultado.valor : valorDeDato(guardado);
    return valor === null ? NADA : { clase: 'valor', ...resultado, valor };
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

  /** La rama elegida de un `?`, pasada al tipo que comparte con la otra. */
  #alTipo(suya: Resultado | null, ajena: Resultado | null): Resultado | null {
    if (suya?.valor.clase !== 'numero' || ajena?.valor.clase === 'puntero') return suya;
    const valor = elegido(suya.valor, ajena?.valor ?? null);
    return valor === null ? null : { ...suya, valor };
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
    if (basta) return { clase: 'valor', valor: entero(esCierto(a.valor) ? 1 : 0), fuentes: a.fuentes };
    const b = this.leer(derecha);
    if (b === null) return NADA;
    return {
      clase: 'valor',
      valor: entero(esCierto(b.valor) ? 1 : 0),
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
      return cumple ? this.#alTipo(si, no) : this.#alTipo(no, si);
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
    const [una, otra] = condicion.valor.numero !== 0 ? [si, no] : [no, si];
    // Se mira qué son sin contar que se leen: de eso se encarga quien use el resultado.
    const [suya, ajena] = [una, otra].map((rama) => this.#saltandoSi(true, () => rama));
    if (suya?.valor.clase !== 'numero' || ajena?.valor.clase === 'puntero') return una;
    const leida = this.leer(una);
    const valor = this.#alTipo(leida, ajena ?? null);
    return valor === null ? NADA : { clase: 'valor', ...valor };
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
      return { clase: 'valor', valor: entero(vale ? 1 : 0), fuentes: basta ? a.fuentes : fuentes };
    }
    if (esComparacion(signo)) {
      const logico = compararValores(this.#ambito.memoria, signo, a.valor, b.valor);
      return logico === null ? NADA : { clase: 'valor', valor: entero(logico ? 1 : 0), fuentes };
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
  return antes.clase === 'numero' && resultado.clase === 'numero' ? calcular(signo, antes, resultado) : null;
}
