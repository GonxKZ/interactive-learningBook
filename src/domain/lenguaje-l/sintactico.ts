/**
 * Analizador sintáctico de L: de las fichas al árbol.
 *
 * Las declaraciones y las sentencias se leen por descenso recursivo, con una función por regla de la
 * gramática. Las expresiones, con el método de Pratt. Al encontrar un error salta hasta un sitio seguro y
 * sigue, para dar todos los errores de una vez.
 */
import {
  hijosDe,
  type Bloque,
  type Declaracion,
  type Expresion,
  type Inicializador,
  type NombreConTipo,
  type Nodo,
  type OperadorBinario,
  type OperadorUnario,
  type Programa,
  type Sentencia,
  type SentenciaLigadura,
  type SentenciaSi,
  type TipoSintactico,
} from './ast.ts';
import { aplanar, type NodoPlano } from './arbol.ts';
import {
  asignacionComoValor,
  asignacionCompuesta,
  bloqueConDosPuntos,
  bloqueConIgual,
  bloqueSinNada,
  bucleDeC,
  bucleSinFinal,
  campoNoCambia,
  cierreAdelantado,
  cierreCambiado,
  cierreDeMas,
  comparacionEncadenada,
  declaracionDentroDeFuncion,
  demasiadoAnidado,
  demasiados,
  dosValoresSeguidos,
  faltaCabecera,
  faltaExpresion,
  faltaFlecha,
  elementosIncompletos,
  faltaPuntoYComa,
  faltaValorDelCampo,
  fueraDeFuncion,
  funcionDentroDeFuncion,
  igualPorComparacion,
  inesperado,
  llaveDeEstructura,
  llaveDeMas,
  noEmpiezaSentencia,
  nombreReservado,
  palabraDeOtroLenguaje,
  palabraMalEscrita,
  prefijoSinParentesis,
  puntoYComaPorComa,
  rangoConFinal,
  sinCerrar,
  sobraVoid,
  sinSalirDeUnBucle,
  sinoSinSi,
  sobra,
  sobraPuntoYComa,
  tipoDelante,
  varFueraDeFuncion,
  type ElementoIncompleto,
  type Esperado,
} from './errores-de-sintaxis.ts';
import { cambiar, rodear, type Arreglo, type ErrorDeL } from './errores.ts';
import { esReservada, type ClaseDeFicha, type Ficha, type PalabraReservada } from './fichas.ts';
import type { ResultadoLexico } from './lexico.ts';
import { enL, reservadaParecida } from './parecidos.ts';
import { tramoVacio, trozoDe, ultimoByte, unirTramos, type Tramo } from './posicion.ts';
import { FUERZAS_DE_L, comoInfijo, minimoADerecha, type TablaDeFuerzas } from './pratt.ts';
import { CONSTANTES_DEL_ANFITRION, NATIVAS, PARTICULA, SOBRECARGADAS, TIPOS_PRIMITIVOS } from './tipos.ts';

/** Niveles que puede tener un árbol, contando del programa a la hoja más honda. */
export const NIVELES_MAXIMOS = 200;
/** Argumentos de una llamada y parámetros de una función. */
export const ARGUMENTOS_MAXIMOS = 255;

/** Las reglas de la gramática que tienen su propia función en el analizador. */
export type ReglaSintactica =
  | 'programa'
  | 'estructura'
  | 'funcion'
  | 'regla'
  | 'firma'
  | 'tipo'
  | 'bloque'
  | 'ligadura'
  | 'asignacion'
  | 'si'
  | 'para'
  | 'devuelve'
  | 'expresion-suelta'
  | 'expresion'
  | 'inicializadores';

/** Lo que va haciendo el analizador. Con esta lista se puede repetir su trabajo paso a paso. */
export type SucesoSintactico =
  | {
      readonly tipo: 'abre';
      readonly regla: ReglaSintactica;
      readonly ficha: number;
      /** En una expresión, la fuerza mínima que admite; `null` en las demás reglas. */
      readonly minimo: number | null;
    }
  | { readonly tipo: 'cierra'; readonly regla: ReglaSintactica; readonly ficha: number }
  | { readonly tipo: 'toma'; readonly ficha: number }
  | {
      /** Pratt mira el operador que viene y decide si se lo queda esta expresión o la de fuera. */
      readonly tipo: 'compara';
      readonly ficha: number;
      readonly operador: string;
      readonly fuerza: number;
      readonly minimo: number;
      readonly entra: boolean;
    }
  | { readonly tipo: 'nodo'; readonly nodo: NodoPlano; readonly ficha: number }
  | { readonly tipo: 'salta'; readonly ficha: number }
  | { readonly tipo: 'error'; readonly error: ErrorDeL; readonly ficha: number };

export interface OpcionesDeSintaxis {
  readonly fuerzas?: TablaDeFuerzas;
  /** Recibe cada suceso en cuanto ocurre. */
  readonly alSuceder?: (suceso: SucesoSintactico) => void;
}

export interface ResultadoSintactico {
  /** Si hay errores, solo lleva las partes que se han podido leer enteras. */
  readonly programa: Programa;
  readonly errores: readonly ErrorDeL[];
}

/** Deja a medias lo que se estaba leyendo y vuelve a la última sentencia o declaración. No sale de aquí. */
class Abandono extends Error {}

const FORMA = {
  estructura: 'Una estructura se declara así: `estructura Punto { x: Num, y: Num }`.',
  funcion: 'Una función se declara así: `fn doble(n: Ent) -> Ent { devuelve 2 * n; }`.',
  regla: 'Una regla se declara así: `regla cae(p: Particula, dt: Num) -> Particula { … }`.',
  anonima: 'Una función sin nombre se escribe así: `fn(n: Ent) -> Ent { devuelve 2 * n; }`.',
  tipo: 'Un tipo es `Ent`, `Num`, `Bool`, `Texto`, el nombre de una estructura o `fn(Ent) -> Ent`.',
  ligadura: 'Una variable se declara con su valor: `sea x = 1;`, o `var x = 1;` si va a cambiar.',
  para: 'Un bucle se escribe así: `para i en 0..10 { … }`.',
  campos: 'Los campos de una estructura se dan con su nombre: `Punto { x: 1.0, y: 2.0 }`.',
  lectura: 'Un campo se lee con un punto y su nombre: `p.x`.',
  llamada: 'Los argumentos de una llamada van entre paréntesis y separados por comas: `max(a, b)`.',
  bloque: 'Las sentencias de un `si`, de un `para` y de una función van entre llaves.',
} as const;

const BUCLES_SIN_FINAL: ReadonlySet<string> = new Set(['while', 'mientras', 'loop', 'until', 'do']);
const SALEN_DE_UN_BUCLE: ReadonlySet<string> = new Set(['break', 'continue']);

const EMPIEZA_SENTENCIA: ReadonlySet<ClaseDeFicha> = new Set(['sea', 'var', 'si', 'para', 'devuelve']);
const EMPIEZA_DECLARACION: ReadonlySet<ClaseDeFicha> = new Set(['estructura', 'regla', 'fn', 'sea', 'var']);
const ARITMETICOS: ReadonlySet<ClaseDeFicha> = new Set(['+', '-', '*', '/', '%', '++']);
const EMPIEZA_VALOR: ReadonlySet<ClaseDeFicha> = new Set([
  'nombre',
  'entero',
  'real',
  'texto',
  'cierto',
  'falso',
  'no',
  'fn',
]);
/** Lo que puede empezar una expresión, además de un valor. */
const EMPIEZA_EXPRESION: ReadonlySet<ClaseDeFicha> = new Set([...EMPIEZA_VALOR, '(', '-']);
const puedeEmpezar = ({ clase }: Ficha): boolean =>
  EMPIEZA_SENTENCIA.has(clase) || EMPIEZA_EXPRESION.has(clase) || clase === 'estructura' || clase === 'regla';
/** Detrás de estas palabras, o delante de `:`, un nombre se está declarando. */
const DECLARAN: ReadonlySet<ClaseDeFicha> = new Set(['sea', 'var', 'fn', 'regla', 'para', 'estructura']);
/** Detrás de un campo o de un parámetro. El `;` es el de C. */
const ACABA_UN_ELEMENTO: ReadonlySet<ClaseDeFicha> = new Set([',', ';', ')', '}']);
/** Lo que puede ir justo detrás de un nombre que se declara. */
const SIGUE_AL_DECLARAR: ReadonlySet<ClaseDeFicha> = new Set(['=', ':', '(', '{', 'en']);

/** Los nombres que ya vienen con L y los que declara el programa en cualquier sitio. */
function nombresDeclarados(fichas: readonly Ficha[]): ReadonlySet<string> {
  const delPrograma = fichas.filter(
    (_, i) => DECLARAN.has(fichas[i - 1]?.clase ?? 'fin') || fichas[i + 1]?.clase === ':',
  );
  return new Set([
    ...CONSTANTES_DEL_ANFITRION,
    ...NATIVAS,
    ...SOBRECARGADAS,
    ...delPrograma.map(({ lexema }) => lexema),
  ]);
}

/** Los nombres que van detrás de `estructura`. */
const estructurasDe = (fichas: readonly Ficha[]): readonly string[] =>
  fichas.filter((_, i) => fichas[i - 1]?.clase === 'estructura').map(({ lexema }) => lexema);

const estaEnLaMismaLinea = (antes: Ficha, despues: Ficha): boolean =>
  antes.tramo.fin.linea === despues.tramo.inicio.linea;

/** Si una ficha no puede empezar un valor porque ahí termina la sentencia. */
const acaba = ({ clase }: Ficha): boolean => clase === ';' || clase === '}' || clase === 'fin';

/** Se mira una sola vez, de atrás adelante: buscarla desde cada ficha tardaría segundos en una línea muy larga. */
function conLlaveDespues(fichas: readonly Ficha[]): ReadonlySet<Ficha> {
  const con = new Set<Ficha>();
  let siguiente: Ficha | null = null;
  for (const ficha of fichas.toReversed()) {
    const sigue = siguiente !== null && con.has(siguiente) && estaEnLaMismaLinea(ficha, siguiente);
    if (ficha.clase === '{' || (sigue && !acaba(ficha))) con.add(ficha);
    siguiente = ficha;
  }
  return con;
}

/** `p.x = 1.0;` escrito como se hace en L: `p = p con { x: 1.0 };`. */
const copiaConCampo = (destino: Expresion, tramo: Tramo, valor: string): Arreglo | null => {
  if (destino.clase !== 'campo' || destino.objeto.clase !== 'identificador') return null;
  const { nombre } = destino.objeto;
  return cambiar(
    tramo,
    `${nombre} = ${nombre} con { ${destino.campo}: ${valor} }`,
    'Hacer una copia con `con`',
  );
};

interface Firma {
  readonly parametros: readonly NombreConTipo[];
  readonly retorno: TipoSintactico | null;
}

interface Lista<T> {
  readonly elementos: readonly T[];
  readonly cierre: Tramo;
}

class Analizador {
  private readonly texto: string;
  private readonly fichas: readonly [Ficha, ...Ficha[]];
  private readonly declarados: ReadonlySet<string>;
  private readonly tipos: ReadonlySet<string>;
  /** Cuántas `}` hay de más en el programa. Con cada una se explica un solo error: una `{` olvidada, por ejemplo. */
  private sobran: number;
  /** Las fichas que tienen una `{` más adelante en su línea, sin que acabe antes la sentencia. */
  private readonly conLlave: ReadonlySet<Ficha>;
  private readonly fuerzas: TablaDeFuerzas;
  private readonly alSuceder: (suceso: SucesoSintactico) => void;
  private errores: ErrorDeL[] = [];
  /** Niveles que cuelgan de cada nodo, para que ningún árbol sea más hondo de lo que aguantan las demás etapas. */
  private readonly alturas = new Map<number, number>();
  private lugar = 0;
  private nodos = 0;
  private niveles = 0;
  /** Las `{` que se han pasado y siguen sin su `}`. */
  private llaves = 0;
  /** La ficha en la que empieza la última sentencia. */
  private empieza = 0;
  /** Dónde se avisó por última vez de que falta un `}`: si faltan tres, basta con decirlo una vez. */
  private avisadoSinCerrar = -1;
  private rendido = false;

  constructor(
    texto: string,
    fichas: readonly [Ficha, ...Ficha[]],
    { fuerzas = FUERZAS_DE_L, alSuceder = () => undefined }: OpcionesDeSintaxis,
  ) {
    this.texto = texto;
    this.fichas = fichas;
    this.declarados = nombresDeclarados(fichas);
    this.tipos = new Set([...TIPOS_PRIMITIVOS.keys(), PARTICULA.nombre, ...estructurasDe(fichas)]);
    const cuantas = (clase: ClaseDeFicha): number => fichas.filter((ficha) => ficha.clase === clase).length;
    this.sobran = cuantas('}') - cuantas('{');
    this.conLlave = conLlaveDespues(fichas);
    this.fuerzas = fuerzas;
    this.alSuceder = alSuceder;
  }

  // Las fichas

  private mirar(delante: number): Ficha {
    return this.fichas[Math.min(this.lugar + delante, this.fichas.length - 1)] ?? this.fichas[0];
  }

  private get ficha(): Ficha {
    return this.mirar(0);
  }

  private get anterior(): Ficha {
    return this.fichas[this.lugar - 1] ?? this.fichas[0];
  }

  private viene(...clases: readonly ClaseDeFicha[]): boolean {
    return clases.includes(this.ficha.clase);
  }

  private avanzar(): Ficha {
    const { ficha } = this;
    if (ficha.clase !== 'fin') {
      this.alSuceder({ tipo: 'toma', ficha: this.lugar });
      this.pasar();
    }
    return ficha;
  }

  /** Hace como si la `{` que falta estuviera, si en el programa sobra una `}` que pueda ser la suya. */
  private abrirLaQueFalta(): boolean {
    if (this.sobran <= 0) return false;
    this.sobran -= 1;
    this.llaves += 1;
    return true;
  }

  private pasar(): void {
    if (this.viene('{')) this.llaves += 1;
    if (this.viene('}')) this.llaves = Math.max(0, this.llaves - 1);
    this.lugar += 1;
  }

  private tomarSi(clase: ClaseDeFicha): Ficha | null {
    return this.viene(clase) ? this.avanzar() : null;
  }

  private exigir(clase: ClaseDeFicha, forma: string, que = `\`${clase}\``): Ficha {
    return this.tomarSi(clase) ?? this.abandonar(inesperado({ que, forma }, this.anterior, this.ficha));
  }

  private exigirNombre(que: string, forma: string): Ficha {
    const { ficha, anterior } = this;
    const esperado: Esperado = { que, forma };
    if (!esReservada(ficha.lexema)) {
      return this.tomarSi('nombre') ?? this.abandonar(inesperado(esperado, anterior, ficha));
    }
    // En `sea para = 1;` lo demás está bien: se toma por nombre y se sigue. En `sea \n si a {` no.
    const seEntiende = DECLARAN.has(anterior.clase) && SIGUE_AL_DECLARAR.has(this.mirar(1).clase);
    if (!seEntiende) return this.abandonar(nombreReservado(ficha, esperado));
    this.anotar(nombreReservado(ficha, esperado));
    return this.avanzar();
  }

  /** Si lo que viene está en otra línea o cierra algo, el `;` se ha olvidado y se sigue como si estuviera. */
  private exigirPuntoYComa(): Tramo {
    const { ficha, anterior } = this;
    if (this.viene(';')) return this.avanzar().tramo;
    // En `sea p = P { a: 1 }};` lo que sobra es la segunda llave, y no falta ningún `;`.
    if (this.viene('}') && this.mirar(1).clase === ';' && this.abrirLaQueFalta()) {
      this.anotar(cierreDeMas(ficha, ficha, 1));
      this.saltar();
      return this.avanzar().tramo;
    }
    if (
      !estaEnLaMismaLinea(anterior, ficha) ||
      this.viene('}', 'fin') ||
      EMPIEZA_SENTENCIA.has(ficha.clase)
    ) {
      const dudosa = this.palabraDudosa();
      if (dudosa !== null) this.abandonar(dudosa);
      // Si se acaba de decir que el programa termina sin cerrar una llave, el `;` va con ella.
      if (this.avisadoSinCerrar !== this.lugar) this.anotar(faltaPuntoYComa(anterior));
      return anterior.tramo;
    }
    return this.abandonar(this.trasUnValor());
  }

  /** Por qué no puede ir ahí lo que viene detrás de un valor. */
  private trasUnValor(): ErrorDeL {
    const { ficha, anterior } = this;
    if (this.viene(')')) return cierreDeMas(ficha, ficha, 1);
    if (this.viene('=')) return asignacionComoValor(ficha.tramo);
    const dudosa = this.palabraDudosa();
    if (dudosa !== null) return dudosa;
    const deFuera = this.viene('nombre') && !this.declarados.has(ficha.lexema) ? enL(ficha.lexema) : null;
    if (deFuera === 'y' || deFuera === 'o') return palabraDeOtroLenguaje(ficha, deFuera);
    return EMPIEZA_VALOR.has(ficha.clase) ? dosValoresSeguidos(anterior, ficha) : sobra(ficha);
  }

  /**
   * La sentencia es un nombre que no existe y detrás hay algo que no encaja. Casi siempre es una palabra de L a
   * medias, mal escrita o de otro lenguaje.
   */
  private palabraDudosa(): ErrorDeL | null {
    const { anterior, ficha } = this;
    if (this.lugar - 1 !== this.empieza || anterior.clase !== 'nombre') return null;
    const { lexema } = anterior;
    const deFuera = enL(lexema);
    const tipo = this.tipoDe(lexema);
    if (tipo !== null && ficha.clase === 'nombre') {
      const enL = this.mirar(1).clase === '(' ? 'fn' : 'sea';
      return tipoDelante({ tipo, deQue: ficha, delante: anterior, enL });
    }
    if (this.declarados.has(lexema)) return null;
    if (deFuera !== null) return palabraDeOtroLenguaje(anterior, deFuera);
    const parecida = reservadaParecida(lexema);
    return parecida === null ? null : palabraMalEscrita(anterior, parecida);
  }

  /** El tipo que nombra una palabra, aunque sea la de otro lenguaje. */
  private tipoDe(palabra: string): string | null {
    const tipo = this.tipos.has(palabra) ? palabra : enL(palabra);
    return tipo !== null && this.tipos.has(tipo) ? tipo : null;
  }

  /** Cómo se dice en L la palabra que viene, si es de otro lenguaje y no un nombre del programa. */
  private get deFuera(): string | null {
    const { lexema } = this.ficha;
    return this.declarados.has(lexema) || this.mirar(1).clase === '=' ? null : enL(lexema);
  }

  private vienePalabra(palabra: PalabraReservada): boolean {
    return this.viene(palabra) || this.deFuera === palabra;
  }

  /** Toma una palabra que ya se ha visto que venía. Si era la de otro lenguaje, lo dice y sigue. */
  private tomarPalabra(): Ficha {
    const { deFuera, ficha } = this;
    if (deFuera !== null) this.anotar(palabraDeOtroLenguaje(ficha, deFuera));
    return this.avanzar();
  }

  // Los errores

  private anotar(error: ErrorDeL): void {
    if (this.rendido) return;
    this.errores.push(error);
    this.alSuceder({ tipo: 'error', error, ficha: this.lugar });
  }

  private abandonar(error: ErrorDeL): never {
    this.anotar(error);
    throw new Abandono();
  }

  /** Con demasiados niveles no se sigue: el resto del programa daría el mismo error una y otra vez. */
  private rendirse(tramo: Tramo): never {
    this.anotar(demasiadoAnidado(NIVELES_MAXIMOS, tramo));
    this.rendido = true;
    this.lugar = this.fichas.length - 1;
    throw new Abandono();
  }

  /** Lee algo y, si hay que abandonarlo, deja el analizador en un sitio desde el que seguir. */
  private intentar<T>(leer: () => T, empieza: ReadonlySet<ClaseDeFicha>, enBloque: boolean): T | null {
    const { llaves } = this;
    try {
      return leer();
    } catch (causa) {
      if (!(causa instanceof Abandono)) throw causa;
      // Siempre se avanza: quien falla en algo que puede empezar otra cosa ya ha tomado su primera palabra.
      this.saltarHasta(empieza, enBloque, llaves);
      return null;
    }
  }

  private saltar(): void {
    this.alSuceder({ tipo: 'salta', ficha: this.lugar });
    this.pasar();
  }

  /**
   * El modo pánico: salta fichas hasta pasar el siguiente `;` o hasta donde pueda empezar otra cosa. Los
   * bloques los salta enteros, con su `sino` o su `;` si lo tienen. `llaves` son las que había abiertas al empezar.
   */
  private saltarHasta(empieza: ReadonlySet<ClaseDeFicha>, enBloque: boolean, llaves: number): void {
    // Las que se han abierto desde entonces son de una estructura a medias, y su `}` no acaba la sentencia.
    // Y una `}` de más con cosas a los dos lados no cierra ningún bloque: es la que se ha colado.
    const enMedio =
      estaEnLaMismaLinea(this.anterior, this.ficha) && estaEnLaMismaLinea(this.ficha, this.mirar(1));
    if (this.viene('}') && enMedio && this.abrirLaQueFalta()) this.saltar();
    const alAbandonar = this.llaves;
    let enEstructura = alAbandonar > llaves;
    while (!this.viene('fin')) {
      const { clase } = this.ficha;
      const empiezaOtra = empieza.has(clase) && (clase !== 'fn' || this.mirar(1).clase === 'nombre');
      if (this.llaves <= alAbandonar && empiezaOtra) break;
      if (this.llaves <= llaves && enBloque && clase === '}') break;
      this.saltar();
      if (this.llaves <= alAbandonar && clase === ';') break;
      if (this.llaves <= llaves && clase === '}') {
        if (!enEstructura && !this.viene('sino', ';')) break;
        enEstructura = false;
      }
    }
    this.llaves = llaves;
  }

  // Las reglas y los nodos

  /** Entra en una regla de la gramática y sale de ella, aunque sea porque se ha abandonado. */
  private regla<T>(regla: ReglaSintactica, leer: () => T, minimo: number | null = null): T {
    if (this.niveles === NIVELES_MAXIMOS) {
      return this.rendirse(this.ficha.tramo);
    }
    this.niveles += 1;
    this.alSuceder({ tipo: 'abre', regla, ficha: this.lugar, minimo });
    try {
      return leer();
    } finally {
      this.niveles -= 1;
      this.alSuceder({ tipo: 'cierra', regla, ficha: this.lugar });
    }
  }

  private numero(): number {
    this.nodos += 1;
    return this.nodos;
  }

  private anadir<N extends Nodo>(nodo: N): N {
    const debajo = hijosDe(nodo).map(({ nodo: { id } }) => this.alturas.get(id) ?? 0);
    const altura = Math.max(0, ...debajo) + 1;
    if (altura > NIVELES_MAXIMOS && nodo.clase !== 'programa') {
      this.rendirse(nodo.tramo);
    }
    this.alturas.set(nodo.id, altura);
    this.alSuceder({ tipo: 'nodo', nodo: aplanar(nodo), ficha: this.lugar });
    return nodo;
  }

  /** Cosas separadas por comas hasta que se cierre lo que `abre`. */
  private lista<T>(
    abre: Ficha,
    simbolo: '(' | '{',
    { forma, comaFinal }: { readonly forma: string; readonly comaFinal: boolean },
    leer: () => T | null,
  ): Lista<T> {
    const cierre = simbolo === '(' ? ')' : '}';
    const elementos: T[] = [];
    let conPuntoYComa = false;
    /** Pasa la coma, o el `;` que hay en su lugar. De los de una lista se avisa una sola vez. */
    const separa = (): boolean => {
      if (this.tomarSi(',') !== null) return true;
      if (!comaFinal || !this.hayPuntoYComaPorComa(cierre)) return false;
      if (!conPuntoYComa) {
        const [este, ...otros] = this.restoDeLaLista().filter(({ clase }) => clase === ';');
        this.anotar(puntoYComaPorComa(este ?? this.ficha, otros));
      }
      conPuntoYComa = true;
      this.avanzar();
      return true;
    };
    /** En la línea siguiente empieza una sentencia: la lista se ha quedado sin cerrar. */
    const empiezaOtraCosa = (): boolean =>
      EMPIEZA_SENTENCIA.has(this.ficha.clase) && !estaEnLaMismaLinea(this.anterior, this.ficha);
    while (!this.viene(cierre, 'fin') && !empiezaOtraCosa()) {
      const elemento = leer();
      if (elemento !== null) elementos.push(elemento);
      if (!separa()) break;
      if (!comaFinal && this.viene(cierre)) this.abandonar(faltaExpresion(this.ficha, this.anterior));
    }
    const ultima = this.tomarSi(cierre);
    if (ultima !== null) return { elementos, cierre: ultima.tramo };
    const cambiado = this.cierreCambiado(abre);
    if (cambiado !== null) return { elementos, cierre: cambiado.tramo };
    const { ficha, anterior } = this;
    const seHaOlvidado = this.viene('fin', ';', '{', '}', ')') || EMPIEZA_SENTENCIA.has(ficha.clase);
    return this.abandonar(
      seHaOlvidado
        ? sinCerrar(abre, simbolo, ficha, anterior)
        : inesperado({ que: `\`,\` o \`${cierre}\``, forma }, anterior, ficha),
    );
  }

  /**
   * Si el `;` que viene separa dos campos o dos parámetros, como en C. Delante de una `}` podría ser el final de
   * la sentencia y faltar la llave: se mira si en el programa están todas.
   */
  private hayPuntoYComaPorComa(cierre: ')' | '}'): boolean {
    if (!this.viene(';')) return false;
    const [siguiente, otra] = [this.mirar(1), this.mirar(2)];
    if (siguiente.clase === cierre) return cierre === ')' || this.sobran >= 0;
    if (siguiente.clase !== 'nombre') return false;
    if (ACABA_UN_ELEMENTO.has(otra.clase)) return cierre === ')' || this.sobran >= 0;
    return otra.clase === ':' || (otra.clase === 'nombre' && this.tipoDe(siguiente.lexema) !== null);
  }

  /** Lo que queda de la lista en la que se está, sin lo que haya entre paréntesis o llaves. */
  private restoDeLaLista(): readonly Ficha[] {
    const resto: Ficha[] = [];
    let abiertas = 0;
    for (const ficha of this.fichas.slice(this.lugar)) {
      const { clase } = ficha;
      if (clase === ')' || clase === '}') abiertas -= 1;
      if (abiertas < 0) break;
      if (abiertas === 0) resto.push(ficha);
      if (clase === '(' || clase === '{') abiertas += 1;
    }
    return resto;
  }

  /** En `escribe("a"};` la llave es un paréntesis mal puesto: en el programa sobra una, y detrás está el `;`. */
  private cierreCambiado(abre: Ficha): Ficha | null {
    const loParece = abre.clase === '(' && this.viene('}') && this.mirar(1).clase === ';';
    if (!loParece || !this.abrirLaQueFalta()) return null;
    this.anotar(cierreCambiado(abre, this.ficha));
    return this.avanzar();
  }

  // Las declaraciones

  programa(): ResultadoSintactico {
    const programa = this.regla('programa', () => {
      const declaraciones: Declaracion[] = [];
      /** Los trozos de sentencias que hay fuera desde la última función. Entre uno y otro se declara algo. */
      let sueltas: readonly Tramo[] = [];
      let seguidas = false;
      let cierre: Tramo | null = null;
      while (!this.viene('fin')) {
        if (this.viene('}') && this.eranDeUnaFuncion(cierre, sueltas)) {
          sueltas = [];
          cierre = null;
          continue;
        }
        const leido = this.intentar(() => this.declaracionOSentencia(), EMPIEZA_DECLARACION, false);
        if (leido === null) continue;
        if ('suelta' in leido) {
          const { tramo } = leido.suelta;
          const ultima = seguidas ? sueltas.at(-1) : undefined;
          sueltas =
            ultima === undefined ? [...sueltas, tramo] : [...sueltas.slice(0, -1), unirTramos(ultima, tramo)];
          seguidas = true;
          continue;
        }
        seguidas = false;
        declaraciones.push(leido);
        if (leido.clase === 'ligadura') continue;
        this.avisarDeSueltas(sueltas);
        sueltas = [];
        cierre = leido.clase === 'estructura' ? null : ultimoByte(leido.cuerpo.tramo);
      }
      this.avisarDeSueltas(sueltas);
      const tramo = unirTramos(this.fichas[0].tramo, this.ficha.tramo);
      return this.anadir<Programa>({ clase: 'programa', id: this.numero(), declaraciones, tramo });
    });
    const errores = this.errores.toSorted((a, b) => a.tramo.inicio.indice - b.tramo.inicio.indice);
    return { programa, errores };
  }

  /** Una expresión sola, sin programa alrededor. */
  soloExpresion(): ExpresionLeida {
    try {
      const expresion = this.expresion();
      if (this.viene('fin')) return { expresion, errores: this.errores };
      this.anotar(this.trasUnValor());
    } catch (causa) {
      if (!(causa instanceof Abandono)) throw causa;
    }
    return { expresion: null, errores: this.errores };
  }

  private avisarDeSueltas(sueltas: readonly Tramo[]): void {
    for (const tramo of sueltas) {
      const arreglo = this.declarados.has('principal')
        ? null
        : rodear(tramo, 'fn principal() {\n', '\n}', 'Meterlo en `principal`');
      this.anotar(fueraDeFuncion(tramo, arreglo));
    }
  }

  /**
   * Ha llegado una `}` que no cierra nada y delante hay sentencias sueltas: son de una función. Si hay otra antes,
   * que acaba en `cierre`, se ha cerrado antes de tiempo. Si no, le falta la cabecera. Se dice eso y se olvida que
   * estaban fuera.
   */
  private eranDeUnaFuncion(cierre: Tramo | null, sueltas: readonly Tramo[]): boolean {
    const desde = cierre?.fin.indice ?? 0;
    const deFuera = this.errores.filter(
      ({ codigo, tramo }) => codigo === 'var-fuera-de-funcion' && tramo.inicio.indice >= desde,
    );
    const [primera] = [...sueltas, ...deFuera.map(({ tramo }) => tramo)].toSorted(
      (a, b) => a.inicio.indice - b.inicio.indice,
    );
    if (primera === undefined || (cierre !== null && trozoDe(this.texto, cierre) !== '}')) return false;
    this.errores = this.errores.filter((error) => !deFuera.includes(error));
    this.anotar(
      cierre === null
        ? faltaCabecera(primera, this.ficha.tramo, !this.declarados.has('principal'))
        : cierreAdelantado(cierre, this.ficha.tramo),
    );
    this.saltar();
    return true;
  }

  private declaracionOSentencia(): Declaracion | { readonly suelta: Sentencia } | null {
    if (this.vienePalabra('estructura')) return this.estructura();
    if (this.vienePalabra('fn')) return this.funcion('funcion');
    if (this.vienePalabra('regla')) return this.funcion('regla');
    if (this.viene('var')) this.anotar(varFueraDeFuncion(this.ficha.tramo));
    if (this.vienePalabra('sea') || this.viene('var')) return this.ligadura();
    if (this.viene('}', ')')) return this.saltarCierres();
    const suelta = this.sentencia();
    return suelta === null ? null : { suelta };
  }

  /** Los cierres seguidos se dicen juntos: de una llave borrada más arriba pueden salir muchos. */
  private saltarCierres(): null {
    const { ficha: primero, lugar } = this;
    while (this.viene('}', ')')) this.saltar();
    this.anotar(cierreDeMas(primero, this.anterior, this.lugar - lugar));
    return null;
  }

  private estructura(): Declaracion {
    return this.regla('estructura', () => {
      const palabra = this.tomarPalabra();
      const nombre = this.exigirNombre('el nombre de la estructura', FORMA.estructura);
      const abre = this.exigir('{', FORMA.estructura);
      const { elementos: campos, cierre } = this.lista(
        abre,
        '{',
        { forma: FORMA.estructura, comaFinal: true },
        this.nombresConTipo('campo-declarado', 'el nombre de un campo', FORMA.estructura),
      );
      return this.anadir({
        clase: 'estructura',
        id: this.numero(),
        nombre: nombre.lexema,
        tramoNombre: nombre.tramo,
        campos,
        tramo: unirTramos(palabra.tramo, cierre),
      });
    });
  }

  /**
   * Lo que lee cada campo o cada parámetro de una lista, o `null` si no se sabe qué es. De los tipos puestos
   * delante y de los que faltan se avisa una sola vez.
   */
  private nombresConTipo(
    clase: NombreConTipo['clase'],
    que: string,
    forma: string,
  ): () => NombreConTipo | null {
    const avisados = new Set<ElementoIncompleto['le']>();
    /** En `Num x, y` el tipo es de los dos. */
    let deVarios = false;
    const avisar = (le: ElementoIncompleto['le']): void => {
      if (avisados.has(le)) return;
      avisados.add(le);
      const [primero, ...otros] = this.incompletosEnLaLista().filter((elemento) => elemento.le === le);
      if (primero !== undefined) this.anotar(elementosIncompletos(clase, primero, otros));
    };
    return () => {
      const tipo = this.viene('nombre') ? this.tipoDe(this.ficha.lexema) : null;
      const conTipoDelante = tipo !== null && this.mirar(1).clase === 'nombre';
      if (!conTipoDelante && !(this.viene('nombre') && ACABA_UN_ELEMENTO.has(this.mirar(1).clase))) {
        deVarios = false;
        return this.nombreConTipo(clase, que, forma);
      }
      if (conTipoDelante) {
        deVarios = true;
        avisar('en-otro-orden');
        this.avanzar();
      } else if (this.ficha.lexema === 'void' && this.anterior.clase === '(' && this.mirar(1).clase === ')') {
        this.anotar(sobraVoid(this.ficha.tramo));
      } else if (!deVarios) avisar(tipo === null ? 'falta-el-tipo' : 'falta-el-nombre');
      this.avanzar();
      return null;
    };
  }

  /** Los que quedan en la lista sin su `nombre: tipo`, desde el que viene, con lo que le pasa a cada uno. */
  private incompletosEnLaLista(): readonly ElementoIncompleto[] {
    let deVarios: string | null = null;
    return this.elementosQueQuedan().flatMap<ElementoIncompleto>(([primera, segunda]) => {
      if (primera === undefined) return [];
      const tipo = primera.clase === 'nombre' ? this.tipoDe(primera.lexema) : null;
      if (tipo !== null && segunda?.clase === 'nombre') {
        deVarios = tipo;
        const tramo = unirTramos(primera.tramo, segunda.tramo);
        return [{ le: 'en-otro-orden', tramo, nombre: segunda.lexema, tipo }];
      }
      if (segunda !== undefined || primera.clase !== 'nombre') {
        deVarios = null;
        return [];
      }
      const { tramo, lexema: nombre } = primera;
      if (deVarios !== null) return [{ le: 'en-otro-orden', tramo, nombre, tipo: deVarios }];
      return [
        { le: tipo === null ? 'falta-el-tipo' : 'falta-el-nombre', tramo, nombre, tipo: tipo ?? 'Num' },
      ];
    });
  }

  /** Lo que queda de la lista en la que se está, partido por sus comas o por los `;` que haya en su lugar. */
  private elementosQueQuedan(): readonly (readonly Ficha[])[] {
    const elementos: Ficha[][] = [[]];
    for (const ficha of this.restoDeLaLista()) {
      if (ACABA_UN_ELEMENTO.has(ficha.clase)) elementos.push([]);
      else elementos.at(-1)?.push(ficha);
    }
    return elementos;
  }

  private nombreConTipo(clase: NombreConTipo['clase'], que: string, forma: string): NombreConTipo {
    const nombre = this.exigirNombre(que, forma);
    this.exigir(':', forma);
    const tipo = this.tipo();
    return this.anadir<NombreConTipo>({
      clase,
      id: this.numero(),
      nombre: nombre.lexema,
      tramoNombre: nombre.tramo,
      tipo,
      tramo: unirTramos(nombre.tramo, tipo.tramo),
    });
  }

  /** Da `null` si la cabecera no se entiende. El cuerpo se ha leído igual. */
  private funcion(clase: 'funcion' | 'regla'): Declaracion | null {
    return this.regla(clase, () => {
      const palabra = this.tomarPalabra();
      const cabecera = this.cabecera(clase);
      if (cabecera === null) return null;
      const { nombre, parametros, retorno } = cabecera;
      const cuerpo = this.bloque();
      return this.anadir({
        clase,
        id: this.numero(),
        nombre: nombre.lexema,
        tramoNombre: nombre.tramo,
        parametros,
        retorno,
        cuerpo,
        tramo: unirTramos(palabra.tramo, cuerpo.tramo),
      });
    });
  }

  /**
   * El nombre y la firma. Si están mal y en la línea no hay ninguna `{`, el cuerpo quedaría suelto y daría un error
   * por sentencia. Cuando en el programa sobra una `}` es la suya, y se lee como si la cabecera estuviera bien.
   */
  private cabecera(clase: 'funcion' | 'regla'): (Firma & { readonly nombre: Ficha }) | null {
    const que = clase === 'regla' ? 'el nombre de la regla' : 'el nombre de la función';
    const { anterior: palabra } = this;
    try {
      const nombre = this.exigirNombre(que, FORMA[clase]);
      return { nombre, ...this.firma(FORMA[clase]) };
    } catch (causa) {
      const seSigue = causa instanceof Abandono && !this.rendido && !this.conLlave.has(this.ficha);
      if (!seSigue || !this.abrirLaQueFalta()) throw causa;
      while (!this.viene('fin') && estaEnLaMismaLinea(palabra, this.ficha)) this.saltar();
      this.sentencias(palabra);
      return null;
    }
  }

  private firma(forma: string): Firma {
    return this.regla('firma', () => {
      const abre = this.exigir('(', forma);
      const { elementos: parametros, cierre } = this.lista(
        abre,
        '(',
        { forma, comaFinal: true },
        this.nombresConTipo('parametro', 'el nombre de un parámetro', forma),
      );
      if (parametros.length > ARGUMENTOS_MAXIMOS) {
        this.anotar(demasiados('parámetros', ARGUMENTOS_MAXIMOS, unirTramos(abre.tramo, cierre)));
      }
      return { parametros, retorno: this.retorno() };
    });
  }

  /** Lo que devuelve una función, detrás de los paréntesis. */
  private retorno(): TipoSintactico | null {
    if (this.tomarSi('->') !== null) return this.tipo();
    // En `fn f():` lo que falta es la `{`, como en Python: detrás no hay ningún tipo.
    const conTipo = this.mirar(1).clase === 'nombre' || this.mirar(1).clase === 'fn';
    if (this.viene(':') && conTipo && estaEnLaMismaLinea(this.ficha, this.mirar(1)))
      this.anotar(faltaFlecha(this.avanzar().tramo));
    else if (this.viene('nombre') && this.mirar(1).clase === '{') {
      this.anotar(faltaFlecha(tramoVacio(this.anterior.tramo.fin)));
    } else return null;
    return this.tipo();
  }

  private tipo(): TipoSintactico {
    return this.regla('tipo', () => {
      const palabra = this.tomarSi('fn');
      if (palabra === null) {
        const { lexema: nombre, tramo } = this.exigirNombre('un tipo', FORMA.tipo);
        return this.anadir({ clase: 'tipo-con-nombre', id: this.numero(), nombre, tramo });
      }
      const abre = this.exigir('(', FORMA.tipo);
      const lista = this.lista(abre, '(', { forma: FORMA.tipo, comaFinal: false }, () => this.tipo());
      const retorno = this.retorno();
      return this.anadir({
        clase: 'tipo-funcion',
        id: this.numero(),
        parametros: lista.elementos,
        retorno,
        tramo: unirTramos(palabra.tramo, retorno?.tramo ?? lista.cierre),
      });
    });
  }

  // Las sentencias

  /** `trasUnValor` dice si lo que hay delante de la `{` es una expresión, como en un `si` o en un `para`. */
  private bloque(trasUnValor = false): Bloque {
    return this.regla('bloque', () => {
      const abre = this.tomarSi('{') ?? this.sinAbrir(trasUnValor);
      return abre === null ? this.unaSentencia() : this.sentencias(abre);
    });
  }

  /** Las sentencias de un bloque hasta su `}`. `abre` es su `{`, o la ficha detrás de la que tenía que estar. */
  private sentencias(abre: Ficha): Bloque {
    const { empieza } = this;
    const sentencias: Sentencia[] = [];
    while (!this.viene('}', 'fin') && !this.empiezaOtraDeclaracion()) {
      const leida = this.intentar(() => this.sentencia(), EMPIEZA_SENTENCIA, true);
      if (leida !== null) sentencias.push(leida);
    }
    // El bloque puede ser el de una función sin nombre: la sentencia de fuera sigue siendo la misma.
    this.empieza = empieza;
    const cierre = this.tomarSi('}');
    if (cierre === null && this.avisadoSinCerrar !== this.lugar) {
      this.avisadoSinCerrar = this.lugar;
      this.anotar(sinCerrar(abre, '{', this.ficha, this.anterior));
    }
    // Se sigue como si estuviera, así que en la cuenta de las llaves del programa también está.
    if (cierre === null) this.sobran += 1;
    const tramo = unirTramos(abre.tramo, cierre?.tramo ?? this.anterior.tramo);
    return this.anadir<Bloque>({ clase: 'bloque', id: this.numero(), sentencias, tramo });
  }

  /**
   * No está la `{` de un bloque. Si aparece más adelante en la misma línea, sobra lo que hay por medio. Si en
   * el programa sobra una `}`, es la suya, y se sigue como si las dos estuvieran. Y si no sobra ninguna, el
   * bloque es la sentencia que viene, como en C: entonces da `null`.
   */
  private sinAbrir(trasUnValor: boolean): Ficha | null {
    const { ficha, anterior } = this;
    const enEstaLinea = !EMPIEZA_SENTENCIA.has(ficha.clase) && this.conLlave.has(ficha);
    if (this.viene(':')) {
      const que = this.mirar(1).clase === '{' ? 'sobra' : this.sobran > 0 ? 'cambia' : 'faltan-las-dos';
      this.anotar(bloqueConDosPuntos(ficha.tramo, que));
      this.saltar();
    } else if (this.viene('=')) this.anotar(bloqueConIgual(ficha.tramo, this.mirar(1).clase === '{'));
    else {
      this.anotar(
        enEstaLinea && trasUnValor
          ? this.trasUnValor()
          : inesperado({ que: '`{`', forma: FORMA.bloque }, anterior, ficha),
      );
    }
    if (enEstaLinea) {
      while (!this.viene('{')) this.saltar();
      return this.avanzar();
    }
    if (acaba(this.ficha)) throw new Abandono();
    const seAbre = this.abrirLaQueFalta();
    // En `fn f() = 1;` ya se ha dicho que el `=` no va ahí: que no lo repita la sentencia.
    if (!puedeEmpezar(this.ficha)) {
      if (!seAbre) throw new Abandono();
      this.saltar();
    }
    return seAbre ? anterior : null;
  }

  private unaSentencia(): Bloque {
    const { tramo: donde } = this.ficha;
    const sentencia = this.sentencia();
    const sentencias = sentencia === null ? [] : [sentencia];
    const tramo = sentencia?.tramo ?? donde;
    return this.anadir<Bloque>({ clase: 'bloque', id: this.numero(), sentencias, tramo });
  }

  /** Dentro de un bloque, algo que solo va fuera y al principio de su línea dice que falta un `}` más arriba. */
  private empiezaOtraDeclaracion(): boolean {
    const conNombre = this.viene('fn') && this.mirar(1).clase === 'nombre';
    return (conNombre || this.viene('estructura', 'regla')) && this.ficha.tramo.inicio.columna === 1;
  }

  private sentencia(): Sentencia | null {
    const { ficha } = this;
    this.empieza = this.lugar;
    if (this.viene(';')) {
      this.anotar(sobraPuntoYComa(ficha));
      this.saltar();
      // En `si a { }; sino { }` el `sino` está solo por culpa de ese `;`.
      if (this.viene('sino')) this.sino();
      return null;
    }
    if (!this.declarados.has(ficha.lexema)) {
      if (BUCLES_SIN_FINAL.has(ficha.lexema)) return this.abandonar(bucleSinFinal(ficha));
      if (SALEN_DE_UN_BUCLE.has(ficha.lexema)) return this.abandonar(sinSalirDeUnBucle(ficha));
    }
    if (this.viene('var') || this.vienePalabra('sea')) return this.ligadura();
    if (this.vienePalabra('si')) return this.si();
    if (this.vienePalabra('para')) return this.mirar(1).clase === '(' ? this.paraDeC() : this.para();
    if (this.vienePalabra('devuelve')) return this.devuelve();
    if (this.vienePalabra('fn') && this.mirar(1).clase === 'nombre') return this.funcionDentroDeFuncion();
    if (this.vienePalabra('estructura')) return this.declaracionDentro('estructura');
    if (this.viene('regla')) return this.declaracionDentro('regla');
    if (this.viene('nombre') && this.mirar(1).clase === '=') return this.asignacion();
    const compuesta = this.compuesta();
    if (compuesta !== null) return this.asignacionCompuesta(compuesta.signo, compuesta.conIgual);
    if (this.vieneOtroSino()) return this.sinoSuelto();
    if (this.viene('{')) return this.bloqueSuelto();
    if (this.viene(')')) return this.abandonar(cierreDeMas(ficha, ficha, 1));
    if (!EMPIEZA_EXPRESION.has(ficha.clase)) {
      return this.abandonar(noEmpiezaSentencia(ficha, this.lugar === 0 ? null : this.anterior));
    }
    return this.expresionSuelta();
  }

  /** Un `sino` sin su `si`, o un `else`. Lo que lleva se lee igual, para ver qué errores tiene. */
  private sinoSuelto(): null {
    const conSi = this.deFuera === 'sino si';
    this.anotar(sinoSinSi(this.avanzar()));
    if (conSi || this.vienePalabra('si')) {
      if (!conSi) this.avanzar();
      this.comparable(false);
      this.bloque(true);
      if (this.vieneOtroSino()) this.sino();
    } else if (this.viene('{')) this.bloque();
    else throw new Abandono();
    return null;
  }

  private bloqueSuelto(): null {
    const { tramo } = this.ficha;
    // Si en el programa hay más `{` que `}`, esta es la que sobra, y no abre nada.
    if (this.sobran < 0) {
      this.sobran += 1;
      this.anotar(llaveDeMas(tramo));
      this.saltar();
      this.llaves -= 1;
      return null;
    }
    this.anotar(bloqueSinNada(tramo));
    this.bloque();
    return null;
  }

  private ligadura(): SentenciaLigadura {
    return this.regla('ligadura', () => {
      const palabra = this.palabraDeLigadura();
      const nombre = this.exigirNombre('el nombre de la variable', FORMA.ligadura);
      const tipo = this.tomarSi(':') === null ? null : this.tipo();
      this.exigir('=', FORMA.ligadura);
      const valor = this.expresion();
      const fin = this.exigirPuntoYComa();
      return this.anadir<SentenciaLigadura>({
        clase: 'ligadura',
        id: this.numero(),
        mutable: palabra.clase === 'var',
        tramoPalabra: palabra.tramo,
        nombre: nombre.lexema,
        tramoNombre: nombre.tramo,
        tipo,
        valor,
        tramo: unirTramos(palabra.tramo, fin),
      });
    });
  }

  /** El `sea` o el `var`, con lo que otros lenguajes ponen entre él y el nombre: `let mut x` o `const int x`. */
  private palabraDeLigadura(): Ficha {
    const [palabra, segunda, nombre] = [this.ficha, this.mirar(1), this.mirar(2)];
    const [mudable, tipo] = [segunda.lexema === 'mut', this.tipoDe(segunda.lexema)];
    if (nombre.clase !== 'nombre' || (!mudable && tipo === null)) return this.tomarPalabra();
    const enL = palabra.clase === 'var' || mudable ? 'var' : 'sea';
    const tramo = unirTramos(palabra.tramo, segunda.tramo);
    // En `sea mut x` lo único que no existe es `mut`.
    const lexema = palabra.clase === 'nombre' ? trozoDe(this.texto, tramo) : segunda.lexema;
    this.anotar(
      tipo === null
        ? palabraDeOtroLenguaje({ ...palabra, lexema, tramo }, enL)
        : tipoDelante({ tipo, deQue: nombre, delante: palabra, enL }),
    );
    this.avanzar();
    this.avanzar();
    return { ...palabra, clase: enL };
  }

  private asignacion(): Sentencia {
    return this.regla('asignacion', () => {
      const nombre = this.avanzar();
      this.avanzar();
      const valor = this.expresion();
      const fin = this.exigirPuntoYComa();
      return this.anadir({
        clase: 'asignacion',
        id: this.numero(),
        nombre: nombre.lexema,
        tramoNombre: nombre.tramo,
        valor,
        tramo: unirTramos(nombre.tramo, fin),
      });
    });
  }

  /**
   * Si la sentencia da valor a una variable o a un campo como en C: `x += 1;`, `p.x += 1;`, `i++;` o `i--;`. Lo
   * que da es el operador que lleva dentro y si trae un `=`.
   */
  private compuesta(): { readonly signo: string; readonly conIgual: boolean } | null {
    if (!this.viene('nombre')) return null;
    let detras = 1;
    while (this.mirar(detras).clase === '.' && this.mirar(detras + 1).clase === 'nombre') detras += 2;
    const [operador, segunda, tercera] = [this.mirar(detras), this.mirar(detras + 1), this.mirar(detras + 2)];
    if (ARITMETICOS.has(operador.clase) && segunda.clase === '=') {
      return { signo: operador.lexema, conIgual: true };
    }
    if (operador.clase === '++' && acaba(segunda)) return { signo: '+', conIgual: false };
    const menosMenos = operador.clase === '-' && segunda.clase === '-' && acaba(tercera);
    return menosMenos ? { signo: '-', conIgual: false } : null;
  }

  /** No existe en L, pero se entiende de sobra: se lee entera y se dice cómo se escribe. */
  private asignacionCompuesta(signo: string, conIgual: boolean): null {
    const destino = this.sufijos(this.primaria(false), false);
    this.avanzar();
    // `++` es una sola ficha. `+=` y `--` son dos.
    if (conIgual || signo === '-') this.avanzar();
    const valor = conIgual ? this.expresion() : null;
    const entero = unirTramos(destino.tramo, this.anterior.tramo);
    const escrito = valor === null ? '1' : trozoDe(this.texto, valor.tramo);
    const operando = valor?.clase === 'binaria' ? `(${escrito})` : escrito;
    const nuevo = `${trozoDe(this.texto, destino.tramo)} ${signo} ${operando}`;
    this.anotar(
      destino.clase === 'identificador'
        ? asignacionCompuesta(
            conIgual ? `${signo}=` : signo.repeat(2),
            entero,
            `${destino.nombre} = ${nuevo}`,
          )
        : campoNoCambia(entero, copiaConCampo(destino, entero, nuevo)),
    );
    this.exigirPuntoYComa();
    return null;
  }

  private si(): SentenciaSi {
    return this.regla('si', () => {
      const palabra = this.tomarPalabra();
      const condicion = this.comparable(false);
      const entonces = this.bloque(true);
      const sino = this.vieneOtroSino() ? this.sino() : null;
      return this.anadir<SentenciaSi>({
        clase: 'si',
        id: this.numero(),
        condicion,
        entonces,
        sino,
        tramo: unirTramos(palabra.tramo, (sino ?? entonces).tramo),
      });
    });
  }

  private vieneOtroSino(): boolean {
    return this.vienePalabra('sino') || this.deFuera === 'sino si';
  }

  private sino(): SentenciaSi | Bloque {
    // `elif` lleva dentro el `si`: en lugar de tomarlo se deja, y es él quien lo dice.
    if (this.deFuera !== 'sino si') this.tomarPalabra();
    return this.vienePalabra('si') || this.deFuera === 'sino si' ? this.si() : this.bloque();
  }

  /** Una expresión en la que un `=` solo puede ser un `==` mal escrito. */
  private comparable(conLlaves: boolean): Expresion {
    const expresion = this.expresion(0, conLlaves);
    while (this.viene('=')) {
      this.anotar(igualPorComparacion(this.ficha.tramo));
      this.avanzar();
      this.expresion(0, conLlaves);
    }
    return expresion;
  }

  private para(): Sentencia {
    return this.regla('para', () => {
      const palabra = this.tomarPalabra();
      const variable = this.exigirNombre('el nombre de la variable', FORMA.para);
      if (this.vienePalabra('en')) this.tomarPalabra();
      else this.exigir('en', FORMA.para);
      const desde = this.expresion(0, false);
      this.exigir('..', FORMA.para);
      if (this.viene('=')) this.abandonar(rangoConFinal(this.ficha.tramo));
      const hasta = this.expresion(0, false);
      const cuerpo = this.bloque(true);
      return this.anadir({
        clase: 'para',
        id: this.numero(),
        variable: variable.lexema,
        tramoVariable: variable.tramo,
        desde,
        hasta,
        cuerpo,
        tramo: unirTramos(palabra.tramo, cuerpo.tramo),
      });
    });
  }

  /** El bucle de C. De la cabecera no se puede aprovechar nada, y el cuerpo se lee para ver qué errores tiene. */
  private paraDeC(): null {
    const { ficha: para } = this;
    const { tramo } = para;
    while (!this.viene('{', 'fin') && estaEnLaMismaLinea(para, this.ficha)) this.saltar();
    this.anotar(bucleDeC(unirTramos(tramo, this.anterior.tramo)));
    this.bloque();
    return null;
  }

  private devuelve(): Sentencia {
    return this.regla('devuelve', () => {
      const palabra = this.tomarPalabra();
      const valor = this.viene(';', '}', 'fin') ? null : this.expresion();
      const tramo = unirTramos(palabra.tramo, this.exigirPuntoYComa());
      return this.anadir({ clase: 'devuelve', id: this.numero(), valor, tramo });
    });
  }

  /** Se lee como si fuera una declaración para encontrar también los errores que tenga dentro. */
  private funcionDentroDeFuncion(): null {
    const cabecera = unirTramos(this.ficha.tramo, this.mirar(1).tramo);
    const nombre = this.mirar(1).lexema;
    const leida = this.funcion('funcion');
    this.tomarSi(';');
    if (leida !== null) this.anotar(funcionDentroDeFuncion(nombre, cabecera, leida.tramo));
    return null;
  }

  /** Se lee entera para que no parezca que sobra una `}`. */
  private declaracionDentro(que: 'estructura' | 'regla'): null {
    const cabecera = unirTramos(this.ficha.tramo, this.mirar(1).tramo);
    if (que === 'estructura') this.estructura();
    else this.funcion('regla');
    this.tomarSi(';');
    this.anotar(declaracionDentroDeFuncion(que, cabecera));
    return null;
  }

  private expresionSuelta(): Sentencia {
    return this.regla('expresion-suelta', () => {
      const expresion = this.expresion();
      if (this.viene('=')) this.darValorAUnCampo(expresion);
      const tramo = unirTramos(expresion.tramo, this.exigirPuntoYComa());
      return this.anadir({ clase: 'expresion', id: this.numero(), expresion, tramo });
    });
  }

  private darValorAUnCampo(destino: Expresion): void {
    this.avanzar();
    const valor = this.expresion();
    const tramo = unirTramos(destino.tramo, valor.tramo);
    this.anotar(campoNoCambia(tramo, copiaConCampo(destino, tramo, trozoDe(this.texto, valor.tramo))));
  }

  // Las expresiones

  /**
   * El bucle de Pratt. Lee un operando y, mientras el operador que viene atraiga con fuerza suficiente, se lo
   * queda y lee su otro operando. `conLlaves` es falso donde una `{` abre un bloque.
   */
  private expresion(minimo = 0, conLlaves = true): Expresion {
    return this.regla(
      'expresion',
      () => {
        let izquierda = this.operando(minimo, conLlaves);
        for (let operador = comoInfijo(this.ficha); operador !== null; operador = comoInfijo(this.ficha)) {
          const { fuerza } = this.fuerzas.infijos[operador];
          const entra = fuerza >= minimo;
          this.alSuceder({ tipo: 'compara', ficha: this.lugar, operador, fuerza, minimo, entra });
          if (!entra) break;
          izquierda = this.operacion(izquierda, operador, conLlaves);
        }
        return izquierda;
      },
      minimo,
    );
  }

  private operacion(izquierdo: Expresion, operador: OperadorBinario, conLlaves: boolean): Expresion {
    const infijo = this.fuerzas.infijos[operador];
    const { tramo: tramoOperador } = this.avanzar();
    const derecho = this.expresion(minimoADerecha(infijo), conLlaves);
    const siguiente = comoInfijo(this.ficha);
    if (
      infijo.asociatividad === 'ninguna' &&
      siguiente !== null &&
      this.fuerzas.infijos[siguiente].fuerza === infijo.fuerza
    ) {
      this.anotar(comparacionEncadenada(operador, siguiente, this.ficha.tramo));
    }
    return this.anadir({
      clase: 'binaria',
      id: this.numero(),
      operador,
      tramoOperador,
      izquierdo,
      derecho,
      tramo: unirTramos(izquierdo.tramo, derecho.tramo),
    });
  }

  private operando(minimo: number, conLlaves: boolean): Expresion {
    if (this.viene('-')) return this.prefijo('-', minimo, conLlaves);
    if (this.vienePalabra('no')) return this.prefijo('no', minimo, conLlaves);
    return this.sufijos(this.primaria(conLlaves), conLlaves);
  }

  private prefijo(operador: OperadorUnario, minimo: number, conLlaves: boolean): Expresion {
    const { tramo: tramoOperador } = this.tomarPalabra();
    const fuerza = this.fuerzas.prefijos[operador];
    const operando = this.expresion(fuerza, conLlaves);
    const tramo = unirTramos(tramoOperador, operando.tramo);
    if (fuerza < minimo) this.anotar(prefijoSinParentesis(operador, tramoOperador, tramo));
    return this.anadir({ clase: 'unaria', id: this.numero(), operador, tramoOperador, operando, tramo });
  }

  private primaria(conLlaves: boolean): Expresion {
    if (this.viene('(')) return this.entreParentesis();
    if (this.viene('fn')) return this.funcionAnonima();
    if (this.viene('nombre')) return this.nombreOEstructura(conLlaves);
    if (!this.viene('entero', 'real', 'texto', 'cierto', 'falso')) {
      const anterior = this.lugar === 0 ? null : this.anterior;
      const compuesta = anterior !== null && ARITMETICOS.has(anterior.clase) && this.viene('=');
      return this.abandonar(
        compuesta
          ? asignacionComoValor(unirTramos(anterior.tramo, this.ficha.tramo))
          : faltaExpresion(this.ficha, anterior),
      );
    }
    const { clase, tramo, valor } = this.avanzar();
    const id = this.numero();
    if (clase === 'entero') return this.anadir({ clase, id, valor: BigInt(valor ?? 0), tramo });
    if (clase === 'real') return this.anadir({ clase, id, valor: Number(valor), tramo });
    if (clase === 'texto') return this.anadir({ clase, id, valor: String(valor), tramo });
    return this.anadir({ clase: 'bool', id, valor: clase === 'cierto', tramo });
  }

  /** Los paréntesis no dejan nodo: solo ensanchan el tramo de lo que llevan dentro. */
  private entreParentesis(): Expresion {
    const abre = this.avanzar();
    const dentro = this.comparable(true);
    const cierre = this.tomarSi(')') ?? this.cierreCambiado(abre);
    if (cierre === null) {
      const { ficha, anterior } = this;
      const falta = this.viene('fin', ';', '{', '}') || EMPIEZA_SENTENCIA.has(ficha.clase);
      return this.abandonar(falta ? sinCerrar(abre, '(', ficha, anterior) : this.trasUnValor());
    }
    return { ...dentro, tramo: unirTramos(abre.tramo, cierre.tramo) };
  }

  private funcionAnonima(): Expresion {
    const palabra = this.avanzar();
    const { parametros, retorno } = this.firma(FORMA.anonima);
    const cuerpo = this.bloque();
    const tramo = unirTramos(palabra.tramo, cuerpo.tramo);
    return this.anadir({ clase: 'funcion-anonima', id: this.numero(), parametros, retorno, cuerpo, tramo });
  }

  private nombreOEstructura(conLlaves: boolean): Expresion {
    const { lexema: nombre, tramo } = this.avanzar();
    // `IDENT { IDENT :` solo puede ser una estructura, aunque aquí la llave abra el bloque. Y delante de una
    // sentencia la llave abre un bloque, aunque aquí pudiera ir una estructura.
    const parece = conLlaves
      ? !EMPIEZA_SENTENCIA.has(this.mirar(1).clase)
      : this.mirar(1).clase === 'nombre' && this.mirar(2).clase === ':';
    if (!this.viene('{') || !parece) {
      return this.anadir({ clase: 'identificador', id: this.numero(), nombre, tramo });
    }
    const llave = this.ficha.tramo;
    const { elementos: campos, cierre } = this.inicializadores();
    const entero = unirTramos(tramo, cierre);
    if (!conLlaves) this.anotar(llaveDeEstructura(`${nombre} {…}`, llave, entero));
    return this.anadir({
      clase: 'literal-estructura',
      id: this.numero(),
      nombre,
      tramoNombre: tramo,
      campos,
      tramo: entero,
    });
  }

  private inicializadores(): Lista<Inicializador> {
    return this.regla('inicializadores', () => {
      // Si falta la `{` y la `}` está, se cuenta como abierta para que no cierre el bloque de fuera.
      if (!this.viene('{')) this.abrirLaQueFalta();
      const abre = this.exigir('{', FORMA.campos);
      return this.lista(abre, '{', { forma: FORMA.campos, comaFinal: true }, () => {
        if (this.viene('nombre') && ACABA_UN_ELEMENTO.has(this.mirar(1).clase)) {
          this.anotar(faltaValorDelCampo(this.avanzar()));
          return null;
        }
        const nombre = this.exigirNombre('el nombre de un campo', FORMA.campos);
        this.exigir(':', FORMA.campos);
        const valor = this.expresion();
        return this.anadir<Inicializador>({
          clase: 'inicializador',
          id: this.numero(),
          nombre: nombre.lexema,
          tramoNombre: nombre.tramo,
          valor,
          tramo: unirTramos(nombre.tramo, valor.tramo),
        });
      });
    });
  }

  /** Llamadas, campos y copias, que se pegan a lo que tienen delante con más fuerza que ningún operador. */
  private sufijos(base: Expresion, conLlaves: boolean): Expresion {
    let expresion = base;
    while (this.viene('(', '.', 'con')) {
      if (this.viene('(')) expresion = this.llamada(expresion);
      else if (this.viene('.')) expresion = this.campo(expresion);
      else expresion = this.copia(expresion, conLlaves);
    }
    return expresion;
  }

  private llamada(funcion: Expresion): Expresion {
    const abre = this.avanzar();
    const forma = { forma: FORMA.llamada, comaFinal: false };
    const { elementos: argumentos, cierre } = this.lista(abre, '(', forma, () => this.expresion());
    if (argumentos.length > ARGUMENTOS_MAXIMOS) {
      this.anotar(demasiados('argumentos', ARGUMENTOS_MAXIMOS, unirTramos(abre.tramo, cierre)));
    }
    const { inicio: sitio } = funcion.tramo;
    const tramo = unirTramos(funcion.tramo, cierre);
    return this.anadir({ clase: 'llamada', id: this.numero(), funcion, argumentos, sitio, tramo });
  }

  private campo(objeto: Expresion): Expresion {
    this.avanzar();
    const { lexema: campo, tramo: tramoCampo } = this.exigirNombre('el nombre del campo', FORMA.lectura);
    const tramo = unirTramos(objeto.tramo, tramoCampo);
    return this.anadir({ clase: 'campo', id: this.numero(), objeto, campo, tramoCampo, tramo });
  }

  private copia(base: Expresion, conLlaves: boolean): Expresion {
    this.avanzar();
    const llave = this.ficha.tramo;
    const { elementos: campos, cierre } = this.inicializadores();
    const tramo = unirTramos(base.tramo, cierre);
    const deQue = base.clase === 'identificador' ? base.nombre : '…';
    if (!conLlaves) this.anotar(llaveDeEstructura(`${deQue} con {…}`, llave, tramo));
    return this.anadir({ clase: 'con', id: this.numero(), base, campos, tramo });
  }
}

/** Lee el árbol de unas fichas que ya están partidas. */
export function analizarSintaxis(
  { texto, fichas }: Pick<ResultadoLexico, 'texto' | 'fichas'>,
  opciones: OpcionesDeSintaxis = {},
): ResultadoSintactico {
  return new Analizador(texto, fichas, opciones).programa();
}

export interface ExpresionLeida {
  /** `null` si no se ha podido leer entera. */
  readonly expresion: Expresion | null;
  readonly errores: readonly ErrorDeL[];
}

/** Lee unas fichas que son una expresión y nada más. Sirve para ver trabajar a Pratt sin un programa alrededor. */
export const analizarExpresion = (
  { texto, fichas }: Pick<ResultadoLexico, 'texto' | 'fichas'>,
  opciones: OpcionesDeSintaxis = {},
): ExpresionLeida => new Analizador(texto, fichas, opciones).soloExpresion();
