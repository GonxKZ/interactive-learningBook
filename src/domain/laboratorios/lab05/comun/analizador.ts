/**
 * El analizador de declaraciones de C23 y C++23: un descenso recursivo, una función por regla de la
 * gramática de N4950 [dcl.decl] y de N3220 §6.7.
 *
 * Lee una o varias sentencias y devuelve su árbol, los errores con su sitio y los pasos que ha dado, uno
 * por idea: «lee `int`», «abre un paréntesis que agrupa», «aplica el `*` pendiente». Con esos pasos el
 * laboratorio enseña al analizador trabajando.
 *
 * Igual que un compilador, necesita saber qué nombra cada identificador para decidir qué está leyendo:
 * `T * x;` es una declaración si `T` es un tipo y una multiplicación si es una variable. Por eso lleva la
 * cuenta de lo que se va declarando, y conoce algunos nombres de la biblioteca estándar.
 *
 * Fuera de su alcance, y lo dice con un error en su sitio: el preprocesador, el interior de las lambdas,
 * `new` y `delete`, los espacios de nombres con nombre, las funciones de conversión, los campos de bits,
 * los enlaces estructurados, las guías de deducción y las especializaciones explícitas.
 */
import type {
  Calificador,
  ClaveDeClase,
  Declarador,
  DeclaradorCompleto,
  DeclaradorFuncion,
  DeclaradorNombre,
  Definicion,
  Enumerador,
  Especificador,
  Expresion,
  IdDeTipo,
  IdNodo,
  Inicializador,
  Nodo,
  NodoBase,
  Noexcept,
  Parametro,
  ParametroDePlantilla,
  Requisito,
  Sentencia,
  ValorDeReferencia,
} from './arbol.ts';
import { hijosDe } from './arbol.ts';
import { nombreDeLaBiblioteca } from './biblioteca.ts';
import type { ClaseDeNombre } from './biblioteca.ts';
import { consejoDe, loQueSobra, noEsDeAqui } from './consejos.ts';
import { lineaYColumna, tokenizar } from './lexico.ts';
import type { ErrorDeAnalisis, Lenguaje, Simbolo } from './lexico.ts';

export type ClaseDePaso =
  | 'especificador'
  | 'abre-grupo'
  | 'prefijo'
  | 'nombre'
  | 'hueco'
  | 'abre-parametros'
  | 'separador'
  | 'otro-nombre'
  | 'cierra-parametros'
  | 'retorno-final'
  | 'array'
  | 'aplica-prefijo'
  | 'cierra-grupo'
  | 'fin-de-declarador'
  | 'bits'
  | 'inicializador'
  | 'definicion'
  | 'requisito'
  | 'fin-de-sentencia'
  | 'expresion'
  | 'alias'
  | 'tipo-de-alias'
  | 'plantilla'
  | 'parametro-de-plantilla'
  | 'cierra-plantilla'
  | 'abre-clase'
  | 'cierra-clase'
  | 'etiqueta'
  | 'error';

/** Una idea del análisis: qué se ha hecho, sobre qué nodo y con qué símbolos, leídos en este paso. */
export interface Paso {
  readonly clase: ClaseDePaso;
  readonly nodo: IdNodo | null;
  readonly simbolos: readonly number[];
}

/** En qué paso empieza un nodo y en cuál queda terminado. */
export interface Momento {
  readonly abre: number;
  readonly cierra: number;
}

/** Un nodo que un error dejó a medio leer. */
export interface NodoAbierto {
  readonly id: IdNodo;
  readonly padre: IdNodo | null;
  readonly desde: number;
  readonly hasta: number;
  readonly simbolos: readonly number[];
}

export interface Analisis {
  readonly texto: string;
  readonly lenguaje: Lenguaje;
  /** Termina en el símbolo `fin`. Un `>>` que cierra dos listas de plantilla aparece partido en dos. */
  readonly simbolos: readonly Simbolo[];
  /** Las sentencias que se han podido leer enteras. */
  readonly sentencias: readonly Sentencia[];
  readonly nodos: Readonly<Record<IdNodo, Nodo>>;
  readonly padres: Readonly<Record<IdNodo, IdNodo | null>>;
  readonly momentos: Readonly<Record<IdNodo, Momento>>;
  readonly abiertos: readonly NodoAbierto[];
  /** De cada símbolo, el nodo que lo ha leído; `null` si nadie, porque un error lo saltó. */
  readonly duenoDe: readonly (IdNodo | null)[];
  readonly pasos: readonly Paso[];
  readonly errores: readonly ErrorDeAnalisis[];
  /** De cada paso de clase `error`, por su número, el error que detuvo la sentencia. */
  readonly fallos: ReadonlyMap<number, ErrorDeAnalisis>;
}

/** Por qué se para el análisis. Con `limite`, porque aquí no se lee, y entonces no se sabe si está mal. */
type Motivo = Pick<ErrorDeAnalisis, 'mensaje' | 'limite'>;
const noSeLeeAqui = (mensaje: string): Motivo => ({ mensaje, limite: true });
const noConoce = (nombre: string): Motivo =>
  noSeLeeAqui(
    `Esta mesa no conoce \`${nombre}\`: de la biblioteca solo sabe los nombres más corrientes, como \`std::vector\`.`,
  );

/** Un error de sintaxis: detiene la sentencia, que se salta hasta su `;`. */
class FalloDeSintaxis extends Error {
  readonly error: ErrorDeAnalisis;
  constructor(error: ErrorDeAnalisis) {
    super(error.mensaje);
    this.error = error;
  }
}

interface Marco {
  readonly id: IdNodo;
  readonly padre: IdNodo | null;
  desde: number;
  hasta: number;
  readonly propios: number[];
}

/** Lo que se ha medido de un nombre sin leerlo: dónde acaba (posición absoluta) y qué es. */
interface NombreMedido {
  readonly fin: number;
  readonly texto: string;
  readonly clase: ClaseDeNombre | null;
}

/** Cómo puede ser un declarador: con nombre, sin él (un tipo) o de las dos maneras (un parámetro). */
type Modo = 'con-nombre' | 'sin-nombre' | 'cualquiera';

interface Opciones {
  /** Detrás puede venir un inicializador entre paréntesis, que se confunde con unos parámetros. */
  readonly inicializable: boolean;
  /** Puede llevar retorno final: no está dentro de un paréntesis ni detrás de un `*` o un `&`. */
  readonly conRetornoFinal: boolean;
}

const CALIFICADORES = new Set(['const', 'volatile', 'restrict', '_Atomic']);
const TIPOS_SIMPLES = new Set([
  'void',
  'bool',
  '_Bool',
  'char',
  'char8_t',
  'char16_t',
  'char32_t',
  'wchar_t',
  'short',
  'int',
  'long',
  'signed',
  'unsigned',
  'float',
  'double',
  '_BitInt',
  '_Complex',
]);
const ALMACENAMIENTO = new Set(['static', 'extern', 'thread_local', '_Thread_local', 'mutable', 'register']);
const SUELTOS = new Set([
  'typedef',
  'inline',
  'virtual',
  'explicit',
  'constexpr',
  'consteval',
  'constinit',
  'friend',
  '_Noreturn',
]);
const CLAVES = new Set(['struct', 'class', 'union', 'enum']);
const ETIQUETAS = new Set(['public', 'private', 'protected']);
const MOLDES = new Set(['static_cast', 'const_cast', 'reinterpret_cast', 'dynamic_cast']);
const NO_ANALIZADAS = new Set([
  'new',
  'delete',
  'throw',
  'co_await',
  'co_yield',
  'typeid',
  'namespace',
  'asm',
  'return',
  'if',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'goto',
  'break',
  'continue',
  'try',
]);
/** Lo que no es un operador, y por tanto no puede ir detrás de `operator`. */
const NUNCA_OPERADOR = new Set([';', '{', '}', ')', ']', ':', '::', '.', '?', '...']);

/** Precedencia de los operadores binarios ([expr.compound]): cuanto más alta, más fuerte. */
const PRECEDENCIA: Readonly<Record<string, number>> = {
  '||': 1,
  '&&': 2,
  '|': 3,
  '^': 4,
  '&': 5,
  '==': 6,
  '!=': 6,
  '<': 7,
  '>': 7,
  '<=': 7,
  '>=': 7,
  '<=>': 8,
  '<<': 9,
  '>>': 9,
  '+': 10,
  '-': 10,
  '*': 11,
  '/': 11,
  '%': 11,
  '.*': 12,
  '->*': 12,
};
const ASIGNACIONES = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
const UNARIOS = new Set(['+', '-', '!', '~', '*', '&', '++', '--']);
/** Lo que sigue a un valor para sacar algo de él, y no puede seguir a un tipo. */
const TRAS_UN_VALOR = ['.', '->', '.*', '->*', '++', '--'];

/** Lo que puede empezar el operando de un molde de C: si tras `(tipo)` viene otra cosa, no es un molde. */
const EMPIEZAN_OPERANDO = new Set(['(', '{', '+', '-', '!', '~', '*', '&', '++', '--']);

/** En qué se convierte lo que se declara detrás de `template <…>`. */
const COMO_PLANTILLA: Readonly<Partial<Record<ClaseDeNombre, ClaseDeNombre>>> = {
  tipo: 'plantilla',
  valor: 'plantilla-de-valor',
};

const CIERRES: Readonly<Record<string, string>> = { '(': ')', '[': ']', '{': '}', '<': '>' };
const ABIERTAS: Readonly<Record<string, string>> = { ')': '(', ']': '[', '}': '{' };
const SIN_CONVERSIONES = noSeLeeAqui(
  'Las funciones de conversión, como `operator int()`, no se analizan aquí.',
);

function calificador(palabra: string): Calificador {
  if (palabra === 'volatile' || palabra === 'restrict' || palabra === '_Atomic') return palabra;
  return 'const';
}

/**
 * Quita los argumentos de plantilla de un nombre: `S<int>::tipo` pasa a `S::tipo`. Entre paréntesis, un
 * `>` compara: `S<(4 > 2)>` pasa a `S`.
 */
function sinArgumentos(nombre: string): string {
  let resultado = '';
  let angulos = 0;
  let parentesis = 0;
  for (const caracter of nombre) {
    if (caracter === '(') parentesis += 1;
    else if (caracter === ')') parentesis -= 1;
    else if (parentesis > 0) continue;
    else if (caracter === '<') angulos += 1;
    else if (caracter === '>') angulos -= 1;
    else if (angulos === 0) resultado += caracter;
  }
  return resultado.replace(/^::/u, '').replace(/\s+/gu, '');
}

/** Lo que puede ir en un declarador antes del nombre. */
const DELANTE_DEL_NOMBRE = ['*', '&', '&&', 'const', 'volatile', '...'];
/** Lo que puede venir detrás de un declarador en una declaración. */
const TRAS_UN_DECLARADOR = ['=', ';', ',', '(', '{', '->', 'requires'];

class Analizador {
  readonly simbolos: Simbolo[];
  readonly nodos: Record<IdNodo, Nodo> = {};
  readonly padres: Record<IdNodo, IdNodo | null> = {};
  readonly momentos: Record<IdNodo, Momento> = {};
  readonly abiertos: NodoAbierto[] = [];
  readonly duenoDe: (IdNodo | null)[];
  readonly pasos: Paso[] = [];
  readonly errores: ErrorDeAnalisis[];
  readonly fallos = new Map<number, ErrorDeAnalisis>();
  private readonly texto: string;
  private readonly lenguaje: Lenguaje;
  private posicion = 0;
  private contador = 0;
  private ultimoPaso = 0;
  private readonly pila: Marco[] = [];
  private readonly abiertoEn = new Map<IdNodo, number>();
  private readonly ambitos: Map<string, ClaseDeNombre>[] = [new Map<string, ClaseDeNombre>()];
  private readonly espaciosUsados: string[] = [];
  /** Los espacios de nombres que se han dejado sin leer. */
  private readonly sinLeer = new Set<string>();
  private claseActual: string | null = null;
  /** La plantilla de clase que se está leyendo. Dentro, `Caja` a secas es un tipo, y `Caja<int>` también vale. */
  private plantillaActual: string | null = null;
  /** Lo siguiente que se lee es lo que declara un `template <…>`. */
  private trasTemplate = false;
  /** Los parámetros de plantilla con `...`: lo que se puede expandir. */
  private readonly paquetes = new Set<string>();
  /** Las plantillas que no necesitan que se les dé ningún argumento: `template <class T = int> struct Caja`. */
  private readonly conTodoPuesto = new Set<string>();
  /** Dónde empieza el parámetro que se está leyendo, o `null` si un `...` solo puede ser un paquete. */
  private inicioDelParametro: number | null = null;
  /** Dentro de `<…>`, un `>` cierra la lista y no compara. */
  private dentroDeAngulos = false;
  /** Se está leyendo el tipo de un molde o de un `sizeof`: sus pasos son parte del de la expresión. */
  private callado = false;
  /** Se está leyendo el tipo de `S{1, 2}`: detrás no va ningún nombre, van los valores. */
  private enUnaExpresion = false;

  constructor(texto: string, lenguaje: Lenguaje) {
    this.texto = texto;
    this.lenguaje = lenguaje;
    const { simbolos, errores } = tokenizar(texto, lenguaje);
    this.simbolos = [...simbolos];
    this.errores = [...errores];
    this.duenoDe = simbolos.map(() => null);
  }

  // ─── El cursor ──────────────────────────────────────────────────────────────────────────────

  private mirar(adelante = 0): Simbolo {
    const indice = Math.max(0, Math.min(this.posicion + adelante, this.simbolos.length - 1));
    return (
      this.simbolos[indice] ?? { clase: 'fin', texto: '', desde: this.texto.length, hasta: this.texto.length }
    );
  }

  /** ¿Hay aquí, `adelante` símbolos más allá, este signo o esta palabra? Nunca confunde una cadena. */
  private es(texto: string, adelante = 0): boolean {
    const simbolo = this.mirar(adelante);
    return simbolo.texto === texto && (simbolo.clase === 'signo' || simbolo.clase === 'palabra');
  }

  /** En C++, `restrict` es un nombre como otro cualquiera: solo cuenta si es una palabra del lenguaje. */
  private esCalificador(): boolean {
    return this.mirar().clase === 'palabra' && CALIFICADORES.has(this.mirar().texto);
  }

  private alFinal(): boolean {
    return this.mirar().clase === 'fin';
  }

  /** Lee el símbolo actual y se lo atribuye al nodo abierto más interno. */
  private consumir(): number {
    const indice = this.posicion;
    const simbolo = this.mirar();
    if (simbolo.clase === 'fin') throw this.fallo('El texto se acaba antes de tiempo.', simbolo);
    const arriba = this.pila.at(-1);
    if (arriba !== undefined) {
      arriba.propios.push(indice);
      this.duenoDe[indice] = arriba.id;
    }
    for (const marco of this.pila) {
      marco.desde = Math.min(marco.desde, simbolo.desde);
      marco.hasta = Math.max(marco.hasta, simbolo.hasta);
    }
    this.posicion += 1;
    return indice;
  }

  private fallo(motivo: string | Motivo, simbolo: Simbolo = this.mirar()): FalloDeSintaxis {
    const suyo = typeof motivo === 'string' ? { mensaje: motivo } : motivo;
    return new FalloDeSintaxis({ ...suyo, desde: simbolo.desde, hasta: simbolo.hasta });
  }

  /** Consume lo que tiene que haber. Si no está, el error señala `culpable`, que suele ser lo que hay en su sitio. */
  private esperar(texto: string, mensaje: string, culpable?: Simbolo): number {
    if (texto === '>' && this.es('>>')) this.partirMayorMayor();
    if (!this.es(texto)) throw this.fallo(mensaje, culpable);
    return this.consumir();
  }

  /** Cierra una pareja abierta en `apertura`, o explica cuál falta. */
  private cerrarPareja(apertura: number): number {
    const abre = this.simbolos[apertura];
    const signo = abre?.texto ?? '(';
    const cierre = CIERRES[signo] ?? ')';
    const { linea, columna } = lineaYColumna(this.texto, abre?.desde ?? 0);
    return this.esperar(
      cierre,
      `Falta el \`${cierre}\` que cierra el \`${signo}\` de la línea ${linea}, columna ${columna}.`,
    );
  }

  /** `>>` al cerrar dos listas de plantilla son dos `>` ([temp.names] ¶4). */
  private partirMayorMayor(adelante = 0): void {
    const doble = this.mirar(adelante);
    const primero: Simbolo = { clase: 'signo', texto: '>', desde: doble.desde, hasta: doble.desde + 1 };
    const segundo: Simbolo = { clase: 'signo', texto: '>', desde: doble.desde + 1, hasta: doble.hasta };
    this.simbolos.splice(this.posicion + adelante, 1, primero, segundo);
    this.duenoDe.splice(this.posicion + adelante, 1, null, null);
  }

  // ─── Nodos y pasos ──────────────────────────────────────────────────────────────────────────

  private abrir(): Marco {
    this.contador += 1;
    const inicio = this.mirar().desde;
    const marco: Marco = {
      id: `nodo-${this.contador}`,
      padre: this.pila.at(-1)?.id ?? null,
      desde: inicio,
      hasta: inicio,
      propios: [],
    };
    this.pila.push(marco);
    this.abiertoEn.set(marco.id, this.pasos.length);
    return marco;
  }

  /** Termina el nodo del marco, que es el más interno, y lo guarda. */
  private cerrar<N extends Nodo>(marco: Marco, hacer: (base: NodoBase) => N): N {
    this.pila.pop();
    const hecho = hacer({ id: marco.id, desde: marco.desde, hasta: marco.hasta, simbolos: marco.propios });
    // Un `[3]` o un `+` se abren cuando lo que tienen a su izquierda ya está leído: al cerrarse lo adoptan.
    const hijos = hijosDe(hecho);
    for (const { id } of hijos) this.padres[id] = marco.id;
    const nodo = { ...hecho, desde: Math.min(marco.desde, ...hijos.map(({ desde }) => desde)) };
    const abre = this.abiertoEn.get(marco.id) ?? this.pasos.length;
    this.nodos[marco.id] = nodo;
    this.padres[marco.id] = marco.padre;
    this.momentos[marco.id] = { abre, cierra: Math.max(abre, this.pasos.length - 1) };
    return nodo;
  }

  /** Lee sin anotar pasos: sus símbolos irán en el paso siguiente. */
  private enSilencio<Leido>(leer: () => Leido): Leido {
    const fuera = this.callado;
    this.callado = true;
    try {
      return leer();
    } finally {
      this.callado = fuera;
    }
  }

  /** Anota un paso con los símbolos leídos desde el anterior. */
  private paso(clase: ClaseDePaso, nodo: IdNodo | null): void {
    if (this.callado) return;
    const simbolos = Array.from({ length: this.posicion - this.ultimoPaso }, (_, i) => this.ultimoPaso + i);
    this.pasos.push({ clase, nodo, simbolos });
    this.ultimoPaso = this.posicion;
  }

  // ─── Los nombres ────────────────────────────────────────────────────────────────────────────

  private buscar(nombre: string): ClaseDeNombre | null {
    for (let nivel = this.ambitos.length - 1; nivel >= 0; nivel -= 1) {
      const clase = this.ambitos[nivel]?.get(nombre);
      if (clase !== undefined) return clase;
    }
    const conocido = nombreDeLaBiblioteca(nombre, this.lenguaje);
    if (conocido !== null) return conocido;
    for (const espacio of this.espaciosUsados) {
      const usado = nombreDeLaBiblioteca(`${espacio}::${nombre}`, this.lenguaje);
      if (usado !== null) return usado;
    }
    return null;
  }

  private declarar(nombre: string, clase: ClaseDeNombre): void {
    const ambito = this.ambitos.at(-1);
    // Una función corriente que se llama como una plantilla no la tapa: `f<int>(i)` sigue valiendo.
    if (clase === 'valor' && ambito?.get(nombre) === 'plantilla-de-valor') return;
    ambito?.set(nombre, clase);
  }

  /** Como `declarar`, y si es un miembro, también con el nombre de su clase delante: `S::tipo`. */
  private declararMiembro(nombre: string, clase: ClaseDeNombre): void {
    // El nombre de un constructor es el de su clase, que dentro de ella sigue siendo un tipo.
    if (nombre === this.claseActual) return;
    this.declarar(nombre, clase);
    if (this.claseActual !== null && this.lenguaje === 'cpp')
      this.ambitos.at(-2)?.set(`${this.claseActual}::${nombre}`, clase);
  }

  /**
   * Mide sin leerlo el nombre, quizá calificado, que empieza `adelante` símbolos más allá. Sirve para
   * decidir antes de comprometerse. No se come un `::` seguido de `*`, que es un puntero a miembro.
   */
  private medirNombre(adelante: number): NombreMedido | null {
    let paso = adelante;
    let texto = '';
    if (this.es('::', paso)) {
      texto = '::';
      paso += 1;
    }
    for (;;) {
      const simbolo = this.mirar(paso);
      if (simbolo.clase !== 'identificador') return null;
      texto += simbolo.texto;
      paso += 1;
      const clase = this.buscar(sinArgumentos(texto));
      if (
        this.es('<', paso) &&
        (clase === 'plantilla' ||
          clase === 'concepto' ||
          clase === 'plantilla-de-valor' ||
          (clase === 'tipo' && texto === this.plantillaActual))
      ) {
        const cierre = this.saltarAngulos(paso);
        if (cierre === null) return null;
        texto += this.texto.slice(this.mirar(paso).desde, this.mirar(cierre - 1).hasta);
        paso = cierre;
      }
      if (this.es('::', paso) && this.mirar(paso + 1).clase === 'identificador') {
        texto += '::';
        paso += 1;
        continue;
      }
      return { fin: this.posicion + paso, texto, clase: this.buscar(sinArgumentos(texto)) };
    }
  }

  /** Cuántos símbolos hay hasta pasado el `>` que cierra el `<` que hay `adelante`, o `null` si no cierra. */
  private saltarAngulos(adelante: number): number | null {
    let angulos = 0;
    let parentesis = 0;
    for (let paso = adelante; ; paso += 1) {
      const simbolo = this.mirar(paso);
      if (simbolo.clase === 'fin') return null;
      if (simbolo.clase !== 'signo') continue;
      // En `decltype(T{} + 1)` las llaves son parte de la expresión. Sueltas, abren otra cosa.
      if (simbolo.texto === ';' || (simbolo.texto === '{' && parentesis === 0)) return null;
      if (simbolo.texto === '(' || simbolo.texto === '[') parentesis += 1;
      else if (simbolo.texto === ')' || simbolo.texto === ']') parentesis -= 1;
      else if (parentesis === 0 && simbolo.texto === '<') angulos += 1;
      else if (parentesis === 0 && simbolo.texto === ',' && ['>', '>>'].includes(this.mirar(paso + 1).texto))
        throw this.fallo('Detrás de la última `,` falta un argumento.', simbolo);
      else if (parentesis === 0 && (simbolo.texto === '>' || simbolo.texto === '>>')) {
        // En `template <class U = V<int>>` el segundo `>` es de fuera.
        if (simbolo.texto === '>>' && angulos === 1 && this.dentroDeAngulos) this.partirMayorMayor(paso);
        angulos -= this.mirar(paso).texto.length;
        if (angulos <= 0) return paso + 1;
      }
    }
  }

  /** ¿Empieza aquí, `adelante` símbolos más allá, un tipo o los especificadores de una declaración? */
  private empiezaEspecificador(adelante = 0): boolean {
    const simbolo = this.mirar(adelante);
    if (simbolo.clase === 'palabra') {
      return (
        CALIFICADORES.has(simbolo.texto) ||
        TIPOS_SIMPLES.has(simbolo.texto) ||
        ALMACENAMIENTO.has(simbolo.texto) ||
        SUELTOS.has(simbolo.texto) ||
        CLAVES.has(simbolo.texto) ||
        ['auto', 'decltype', 'typename', 'typeof', 'typeof_unqual', 'alignas', '_Alignas'].includes(
          simbolo.texto,
        )
      );
    }
    if (this.es('[', adelante) && this.es('[', adelante + 1)) return true;
    const nombre = this.medirNombre(adelante);
    return (
      nombre !== null &&
      (nombre.clase === 'tipo' || nombre.clase === 'plantilla' || nombre.clase === 'concepto')
    );
  }

  /** ¿Empieza aquí el nombre de un constructor o de un destructor? Dentro de su clase, `S(`; fuera, `S::S(`. */
  private empiezaConstructor(): boolean {
    if (this.claseActual !== null) {
      return this.es('~') || (this.mirar().texto === this.claseActual && this.es('(', 1));
    }
    const nombre = this.medirNombre(0);
    if (nombre === null) return false;
    const tras = nombre.fin - this.posicion;
    if (this.es('::', tras) && this.es('~', tras + 1)) return true;
    const [ultimo, clase] = sinArgumentos(nombre.texto).split('::').reverse();
    return ultimo === clase && this.es('(', tras);
  }

  // ─── Sentencias ─────────────────────────────────────────────────────────────────────────────

  unidad(): Sentencia[] {
    const sentencias: Sentencia[] = [];
    while (!this.alFinal()) {
      const antes = this.posicion;
      if (this.es(';')) {
        this.consumir();
        this.paso('fin-de-sentencia', null);
        continue;
      }
      const sentencia = this.sentenciaProtegida(null);
      if (sentencia !== null) sentencias.push(sentencia);
      if (this.posicion === antes) {
        this.posicion += 1;
        this.ultimoPaso = this.posicion;
      }
    }
    return sentencias;
  }

  /** Una sentencia, o `null` si tiene un error, que se anota antes de saltar hasta su final. */
  private sentenciaProtegida(cierre: string | null): Sentencia | null {
    const altura = this.pila.length;
    const ambitos = this.ambitos.length;
    const angulos = this.dentroDeAngulos;
    try {
      return this.sentencia();
    } catch (error) {
      if (!(error instanceof FalloDeSintaxis)) throw error;
      this.errores.push(error.error);
      this.fallos.set(this.pasos.length, error.error);
      this.paso('error', this.pila.at(-1)?.id ?? null);
      while (this.pila.length > altura) {
        const marco = this.pila.pop();
        if (marco === undefined) break;
        this.abiertos.push({
          id: marco.id,
          padre: marco.padre,
          desde: marco.desde,
          hasta: marco.hasta,
          simbolos: marco.propios,
        });
        const abre = this.abiertoEn.get(marco.id) ?? this.pasos.length - 1;
        this.momentos[marco.id] = { abre, cierra: this.pasos.length - 1 };
      }
      this.ambitos.length = ambitos;
      this.dentroDeAngulos = angulos;
      this.saltarHasta(cierre);
      this.ultimoPaso = this.posicion;
      return null;
    }
  }

  /** Salta hasta pasado el `;` que termina la sentencia, sin salir de la pareja en la que se está. */
  private saltarHasta(cierre: string | null): void {
    let profundidad = 0;
    while (!this.alFinal()) {
      if (profundidad === 0 && cierre !== null && this.es(cierre)) return;
      const texto = this.mirar().clase === 'signo' ? this.mirar().texto : '';
      this.posicion += 1;
      if (texto === '{' || texto === '(' || texto === '[') profundidad += 1;
      else if (texto === '}' || texto === ')' || texto === ']') profundidad -= 1;
      if (profundidad <= 0 && (texto === ';' || texto === '}')) return;
    }
  }

  private sentencia(trasPlantilla = false): Sentencia {
    const simbolo = this.mirar();
    if (['}', ')', ']'].some((texto) => this.es(texto)))
      throw this.fallo(
        `\`${simbolo.texto}\` no cierra nada: no hay ningún \`${ABIERTAS[simbolo.texto] ?? ''}\` abierto.`,
      );
    if (this.es('{'))
      throw this.fallo(
        noSeLeeAqui('Un bloque entre llaves no se analiza aquí: el laboratorio lee declaraciones sueltas.'),
      );
    // En C, `using` y `template` son nombres: solo se sabe lo que se quería escribir por lo que llevan detrás.
    const deCpp =
      (simbolo.texto === 'using' && this.es('=', 2)) || (simbolo.texto === 'template' && this.es('<', 1));
    if (this.lenguaje === 'c' && deCpp)
      throw this.fallo(`\`${simbolo.texto}\` es de C++. En C es un nombre como otro cualquiera.`);
    if (this.lenguaje === 'cpp' && this.es('template')) return this.plantilla();
    if (this.lenguaje === 'cpp' && this.es('using')) return this.usando();
    if (this.lenguaje === 'cpp' && this.es('concept')) {
      if (trasPlantilla) return this.concepto();
      throw this.fallo('Un concepto lleva siempre su plantilla delante: `template <class T> concept …`.');
    }
    if (simbolo.clase === 'palabra' && ETIQUETAS.has(simbolo.texto) && this.es(':', 1))
      return this.etiqueta();
    if (this.es('static_assert') || this.es('_Static_assert')) {
      throw this.fallo(
        noSeLeeAqui(
          'Las comprobaciones con `static_assert` no se analizan aquí: el laboratorio lee declaraciones.',
        ),
      );
    }
    if (this.es('namespace')) this.sinLeer.add(this.mirar(1).texto);
    if (simbolo.clase === 'palabra' && NO_ANALIZADAS.has(simbolo.texto)) {
      throw this.fallo(
        noSeLeeAqui(
          `\`${simbolo.texto}\` no se analiza aquí: el laboratorio lee declaraciones y expresiones sencillas.`,
        ),
      );
    }
    const desconocido = simbolo.clase === 'identificador' && this.buscar(simbolo.texto) === null;
    const consejo = desconocido ? consejoDe(simbolo.texto, this.lenguaje) : null;
    const causa = consejo ?? this.plantillaDesconocida();
    if (causa !== null) throw this.fallo(causa);
    if (this.empiezaGuia()) return this.guia();
    if (this.esDeclaracion()) return this.declaracion();
    if (this.claseActual !== null) throw this.fallo('Dentro de una clase solo van declaraciones.');
    return this.sentenciaDeExpresion();
  }

  /** ¿Empieza aquí una guía de deducción, como `Caja(T*) -> Caja<T>;`? */
  private empiezaGuia(): boolean {
    if (this.lenguaje === 'c') return false;
    const nombre = this.medirNombre(this.es('explicit') ? 1 : 0);
    if (nombre?.clase !== 'plantilla') return false;
    const abre = nombre.fin - this.posicion;
    const cierre = this.es('(', abre) ? this.trasLaPareja(abre) : null;
    return cierre !== null && this.es('->', cierre);
  }

  private guia(): Sentencia {
    const marco = this.abrir();
    const explicita = this.es('explicit');
    if (explicita) this.consumir();
    const nombre = this.medirNombre(0);
    while (nombre !== null && this.posicion < nombre.fin) this.consumir();
    this.paso('especificador', marco.id);
    const declarador = this.funcion(this.hueco(), true);
    this.esperar(';', 'Falta el `;` que termina la guía de deducción.');
    this.paso('fin-de-sentencia', marco.id);
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'sentencia',
      clase: 'guia',
      plantilla: nombre?.texto ?? '',
      explicita,
      declarador,
    }));
  }

  /** ¿Es una declaración lo que empieza aquí? Si puede serlo, lo es ([stmt.ambig] ¶1). */
  private esDeclaracion(): boolean {
    if (this.esConstruccion()) return false;
    if (this.empiezaEspecificador() || this.empiezaConstructor() || this.es('operator')) return true;
    const nombre = this.medirNombre(0);
    if (nombre?.clase !== null) return false;
    // Un nombre que nadie ha declarado y tras el que solo puede venir un declarador: como hace Clang, se
    // toma por un tipo que no se conoce, y se avisa.
    return this.pareceDeclarador(nombre.fin);
  }

  /**
   * `T(5);` hace un `T` y lo tira, y `T(a);` declara `a`. Es lo primero solo si lo que sigue al tipo no se puede
   * leer como un declarador ([stmt.ambig] ¶1).
   */
  private esConstruccion(): boolean {
    if (this.lenguaje === 'c' || this.claseActual !== null || this.empiezaConstructor()) return false;
    const abre = this.trasElTipo(0);
    if (abre === null) return false;
    if (this.es('{', abre)) return true;
    if (!this.es('(', abre)) return false;
    const fin = this.medirDeclarador(abre, 'exige');
    if (fin !== null) return !TRAS_UN_DECLARADOR.some((texto) => this.es(texto, fin));
    // `T(*);` está mal de las dos maneras. Lo que se quería era declarar, y falta el nombre.
    const conPrefijo =
      DELANTE_DEL_NOMBRE.some((texto) => this.es(texto, abre + 1)) || this.medirMiembro(abre + 1) !== null;
    if (!conPrefijo) return true;
    // En `int (*a;` falta un paréntesis: se lee como lo que parece, y el error sale en su sitio.
    return this.trasLaPareja(abre) !== null && this.medirDeclarador(abre, 'admite') === null;
  }

  /** `T{…}` y `T(5)` hacen un valor. `T()`, `T(int)` y `T(*)(int)`, a solas, son tipos. */
  private haceUnValor(adelante: number, nombre: 'admite' | 'prohibe'): boolean {
    const tras = this.lenguaje === 'c' ? null : this.trasElTipo(adelante);
    if (tras === null) return false;
    if (this.es('{', tras)) return true;
    if (!this.es('(', tras)) return false;
    const fin = this.medirDeclarador(tras, nombre);
    // En `(S().n)`, `S()` parece un tipo hasta que llega el punto: detrás de un tipo no puede haber ninguno.
    return fin === null || TRAS_UN_VALOR.some((texto) => this.es(texto, fin));
  }

  /** Dónde acaba un tipo de una sola palabra o con nombre, o `null` si aquí no hay uno. */
  private trasElTipo(adelante: number): number | null {
    const simbolo = this.mirar(adelante);
    if (simbolo.clase === 'palabra') return TIPOS_SIMPLES.has(simbolo.texto) ? adelante + 1 : null;
    const nombre = this.medirNombre(adelante);
    const esTipo = nombre?.clase === 'tipo' || (nombre?.clase === 'plantilla' && nombre.texto.endsWith('>'));
    return esTipo ? nombre.fin - this.posicion : null;
  }

  /**
   * Cuántos símbolos hay hasta el final del declarador que empieza `adelante`, o `null` si no se puede leer
   * como uno. Con `prohibe` se busca el declarador sin nombre de un tipo escrito a solas.
   */
  private medirDeclarador(adelante: number, nombre: 'exige' | 'admite' | 'prohibe'): number | null {
    let paso = adelante;
    for (;;) {
      const punteros = this.medirMiembro(paso);
      if (punteros !== null) paso = punteros;
      else if (DELANTE_DEL_NOMBRE.some((texto) => this.es(texto, paso))) paso += 1;
      else break;
    }
    const propio = this.medirNombre(paso);
    if (propio !== null) {
      if (nombre === 'prohibe') return null;
      paso = propio.fin - this.posicion;
    } else {
      const dentro = this.es('(', paso) && !this.empiezanParametros(paso + 1);
      const fin = dentro ? this.medirDeclarador(paso + 1, nombre) : null;
      if (fin !== null && this.es(')', fin)) paso = fin + 1;
      else if (dentro || nombre === 'exige') return null;
    }
    return this.trasLosSufijos(paso);
  }

  /** Pasa los `[…]` y las listas de parámetros. Unos paréntesis con un valor dentro ya no son del declarador. */
  private trasLosSufijos(adelante: number): number | null {
    let paso = adelante;
    while (this.es('[', paso) || (this.es('(', paso) && this.empiezanParametros(paso + 1))) {
      const cierre = this.trasLaPareja(paso);
      if (cierre === null) return null;
      paso = cierre;
      while (['const', 'volatile', '&', '&&', 'noexcept'].some((texto) => this.es(texto, paso))) paso += 1;
    }
    return paso;
  }

  /** `S::*`, con todos los nombres que lleve delante. */
  private medirMiembro(adelante: number): number | null {
    let paso = this.es('::', adelante) ? adelante + 1 : adelante;
    while (this.mirar(paso).clase === 'identificador') {
      const cierre = this.es('<', paso + 1) ? this.saltarAngulos(paso + 1) : paso + 1;
      if (cierre === null || !this.es('::', cierre)) return null;
      if (this.es('*', cierre + 1)) return cierre + 2;
      paso = cierre + 1;
    }
    return null;
  }

  private empiezanParametros(adelante: number): boolean {
    if (this.es(')', adelante) || this.es('...', adelante)) return true;
    if (this.medirMiembro(adelante) !== null) return false;
    return this.empiezaEspecificador(adelante) && !this.haceUnValor(adelante, 'admite');
  }

  /** Cuántos símbolos hay hasta pasado el cierre del `(` o el `[` que hay `adelante`, o `null` si no cierra. */
  private trasLaPareja(adelante: number): number | null {
    let abiertos = 0;
    for (let paso = adelante; this.mirar(paso).clase !== 'fin'; paso += 1) {
      if (this.es('(', paso) || this.es('[', paso)) abiertos += 1;
      else if (this.es(')', paso) || this.es(']', paso)) abiertos -= 1;
      if (abiertos === 0) return paso + 1;
      if (this.es(';', paso)) return null;
    }
    return null;
  }

  /** ¿Lo que hay en la posición absoluta `desde` solo puede ser un declarador? */
  private pareceDeclarador(desde: number): boolean {
    const adelante = desde - this.posicion;
    const detras = this.mirar(adelante);
    if (detras.clase === 'identificador') return true;
    // `Entero auto x`, con un concepto que no se conoce.
    if (detras.texto === 'auto' || detras.texto === 'decltype') return true;
    const prefijo = detras.clase === 'signo' && ['*', '&', '&&'].includes(detras.texto);
    return prefijo && this.mirar(adelante + 1).clase === 'identificador' && this.es(';', adelante + 2);
  }

  private etiqueta(): Sentencia {
    const marco = this.abrir();
    const palabra = this.mirar().texto;
    this.consumir();
    this.consumir();
    this.paso('etiqueta', marco.id);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'sentencia', clase: 'etiqueta', palabra }));
  }

  private sentenciaDeExpresion(): Sentencia {
    const marco = this.abrir();
    const expresion = this.expresion(true);
    this.paso('expresion', marco.id);
    const { texto } = this.mirar(-1);
    const dosNombres = expresion.clase === 'nombre' && this.mirar().clase === 'identificador';
    this.esperar(
      ';',
      dosNombres && this.buscar(texto) === 'valor'
        ? `\`${texto}\` es el nombre de una variable o de una función, y no un tipo: detrás no puede ir otro nombre. Si también hay una clase que se llama así, se escribe \`struct ${texto}\`.`
        : 'Falta el `;` que termina la sentencia.',
    );
    this.paso('fin-de-sentencia', marco.id);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'sentencia', clase: 'expresion', expresion }));
  }

  /** `using X = tipo;`, `using namespace std;` o `using std::string;`. */
  private usando(): Sentencia {
    if (this.mirar(1).clase === 'identificador' && this.es('=', 2)) return this.alias();
    const marco = this.abrir();
    this.consumir();
    const deEspacio = this.es('namespace');
    if (deEspacio) this.consumir();
    const nombre = this.medirNombre(0);
    if (deEspacio && nombre?.clase !== 'espacio') {
      throw this.fallo('Detrás de `using namespace` va el nombre de un espacio de nombres, como `std`.');
    }
    if (nombre === null || nombre.clase === null) {
      throw this.fallo(
        'Detrás de `using` va un alias (`using X = tipo;`) o un nombre que ya existe, como `std::string`.',
      );
    }
    while (this.posicion < nombre.fin) this.consumir();
    if (deEspacio) this.espaciosUsados.push(sinArgumentos(nombre.texto));
    else this.declarar(sinArgumentos(nombre.texto).replace(/^.*::/u, ''), nombre.clase);
    this.paso('etiqueta', marco.id);
    this.esperar(';', 'Falta el `;` que termina la sentencia.');
    this.paso('fin-de-sentencia', marco.id);
    const palabra = deEspacio ? 'using namespace' : 'using';
    return this.cerrar(marco, (base) => ({ ...base, regla: 'sentencia', clase: 'etiqueta', palabra }));
  }

  private alias(): Sentencia {
    const marco = this.abrir();
    this.consumir();
    this.paso('alias', marco.id);
    const nombre = this.nombreDeclarado(false);
    this.esperar('=', 'Falta el `=` del alias: `using Nombre = tipo;`.');
    this.paso('tipo-de-alias', marco.id);
    const tipo = this.idDeTipo();
    this.declararMiembro(nombre.nombre, 'tipo');
    this.esperar(';', 'Falta el `;` que termina el alias.');
    this.paso('fin-de-sentencia', marco.id);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'sentencia', clase: 'alias', nombre, tipo }));
  }

  private concepto(): Sentencia {
    const marco = this.abrir();
    this.consumir();
    this.paso('alias', marco.id);
    const nombre = this.nombreDeclarado(false);
    this.esperar('=', 'Falta el `=` del concepto: `concept Nombre = condición;`.');
    this.paso('tipo-de-alias', marco.id);
    const restriccion = this.expresionDeRequisito();
    this.paso('requisito', marco.id);
    this.declarar(nombre.nombre, 'concepto');
    this.esperar(';', 'Falta el `;` que termina el concepto.');
    this.paso('fin-de-sentencia', marco.id);
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'sentencia',
      clase: 'concepto',
      nombre,
      restriccion,
    }));
  }

  private plantilla(): Sentencia {
    const marco = this.abrir();
    this.consumir();
    const abre = this.esperar('<', 'Detrás de `template` va la lista de parámetros entre `<` y `>`.');
    this.paso('plantilla', marco.id);
    this.ambitos.push(new Map());
    const propios = new Set<string>();
    let todoPuesto = false;
    try {
      const parametros: ParametroDePlantilla[] = [];
      const angulos = this.dentroDeAngulos;
      this.dentroDeAngulos = true;
      while (!this.es('>') && !this.es('>>')) {
        const parametro = this.parametroDePlantilla();
        if (parametro.nombre !== null) propios.add(parametro.nombre);
        parametros.push(parametro);
        if (!this.es(',')) break;
        this.consumir();
        this.paso('separador', marco.id);
        if (this.es('>')) throw this.fallo('Detrás de la última `,` falta un parámetro.');
      }
      this.dentroDeAngulos = angulos;
      if (parametros.length === 0) {
        throw this.fallo(
          noSeLeeAqui('Las especializaciones explícitas, con `template <>`, no se analizan aquí.'),
        );
      }
      this.cerrarPareja(abre);
      this.paso('cierra-plantilla', marco.id);
      let requisito: Expresion | null = null;
      if (this.es('requires')) {
        this.consumir();
        requisito = this.expresionDeRequisito();
        this.paso('requisito', marco.id);
      }
      todoPuesto = parametros.every(
        ({ paquete, porDefecto, parametro }) =>
          paquete || porDefecto !== null || (parametro?.porDefecto ?? null) !== null,
      );
      this.trasTemplate = true;
      const declaracion = this.sentencia(true);
      return this.cerrar(marco, (base) => ({
        ...base,
        regla: 'sentencia',
        clase: 'plantilla',
        parametros,
        requisito,
        declaracion,
      }));
    } finally {
      this.trasTemplate = false;
      for (const nombre of propios) this.paquetes.delete(nombre);
      // Lo que declara la plantilla sigue visible fuera; sus parámetros, no. Una clase, un alias o una
      // función declarados dentro son plantillas, y lo que haya dentro de la clase no.
      const declarados = this.ambitos.pop() ?? new Map<string, ClaseDeNombre>();
      for (const [nombre, clase] of declarados) {
        if (propios.has(nombre)) continue;
        this.declarar(nombre, nombre.includes('::') ? clase : (COMO_PLANTILLA[clase] ?? clase));
        if (todoPuesto) this.conTodoPuesto.add(nombre);
      }
    }
  }

  private parametroDePlantilla(): ParametroDePlantilla {
    const marco = this.abrir();
    const concepto = this.medirNombre(0);
    if (this.es('class') || this.es('typename') || concepto?.clase === 'concepto') {
      let nombreDelConcepto: string | null = null;
      if (concepto?.clase === 'concepto') {
        while (this.posicion < concepto.fin) this.consumir();
        nombreDelConcepto = concepto.texto;
      } else this.consumir();
      const paquete = this.es('...');
      if (paquete) this.consumir();
      let nombre: string | null = null;
      if (this.mirar().clase === 'identificador') {
        nombre = this.mirar().texto;
        this.consumir();
        this.declarar(nombre, 'tipo');
        if (paquete) this.paquetes.add(nombre);
      }
      let porDefecto: IdDeTipo | null = null;
      if (this.es('=')) {
        this.consumir();
        porDefecto = this.enSilencio(() => this.idDeTipo());
      }
      this.paso('parametro-de-plantilla', marco.id);
      return this.cerrar(marco, (base) => ({
        ...base,
        regla: 'parametro-de-plantilla',
        forma: 'tipo',
        nombre,
        paquete,
        concepto: nombreDelConcepto,
        parametro: null,
        porDefecto,
      }));
    }
    if (this.es('template'))
      throw this.fallo(noSeLeeAqui('Los parámetros que son a su vez plantillas no se analizan aquí.'));
    const parametro = this.parametro(true);
    const declarado = nombreDe(parametro.declarador);
    if (declarado?.paquete === true) this.paquetes.add(declarado.nombre);
    this.paso('parametro-de-plantilla', marco.id);
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'parametro-de-plantilla',
      forma: 'valor',
      nombre: declarado?.nombre ?? null,
      paquete: declarado?.paquete ?? false,
      concepto: null,
      parametro,
      porDefecto: null,
    }));
  }

  // ─── Declaraciones ──────────────────────────────────────────────────────────────────────────

  private declaracion(): Sentencia {
    const marco = this.abrir();
    const especificadores = this.especificadores('declaracion');
    if (this.es('[') && especificadores.some(({ clase }) => clase === 'marcador'))
      throw this.fallo(
        noSeLeeAqui('Los enlaces estructurados, como `auto [a, b] = …;`, no se analizan aquí.'),
      );
    const esTypedef = especificadores.some((uno) => uno.clase === 'suelto' && uno.palabra === 'typedef');
    const declaradores: DeclaradorCompleto[] = [];
    // `struct S;` o `struct S { … };`: una clase sin nombres que declarar.
    const soloClase =
      this.es(';') && especificadores.some((uno) => uno.clase === 'nombre' && uno.clave !== null);
    if (!soloClase) {
      for (;;) {
        const completo = this.declaradorCompleto(esTypedef);
        declaradores.push(completo);
        if (completo.definicion?.forma === 'cuerpo') {
          return this.cerrar(marco, (base) => ({
            ...base,
            regla: 'sentencia',
            clase: 'declaracion',
            especificadores,
            declaradores,
          }));
        }
        if (!this.es(',')) break;
        this.consumir();
        this.paso('otro-nombre', marco.id);
      }
    }
    const anterior = this.mirar(-1);
    this.esperar(
      ';',
      loQueSobra(anterior.texto, this.mirar().texto, this.lenguaje, this.claseActual !== null) ??
        'Falta el `;` que termina la declaración, o una `,` antes del nombre siguiente.',
      noEsDeAqui(anterior.texto, this.lenguaje) ? anterior : undefined,
    );
    this.paso('fin-de-sentencia', marco.id);
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'sentencia',
      clase: 'declaracion',
      especificadores,
      declaradores,
    }));
  }

  private declaradorCompleto(esTypedef: boolean): DeclaradorCompleto {
    const marco = this.abrir();
    // Un campo de bits puede no tener nombre: `int : 0;`.
    const sinNombre = this.claseActual !== null && this.es(':');
    const declarador = sinNombre ? this.hueco() : this.declarador('con-nombre', true);
    const nombre = nombreDe(declarador);
    // En C, los miembros tienen sus propios nombres, y no tapan a los de fuera (§6.2.3 ¶1).
    const aparte = this.lenguaje === 'c' && this.claseActual !== null;
    if (nombre !== null && !aparte) this.declararMiembro(nombre.nombre, esTypedef ? 'tipo' : 'valor');
    this.paso('fin-de-declarador', marco.id);
    let requisito: Expresion | null = null;
    if (this.lenguaje === 'cpp' && this.es('requires')) {
      this.consumir();
      requisito = this.expresionDeRequisito();
      this.paso('requisito', marco.id);
    }
    const esFuncion = declaraFuncion(declarador);
    if (esFuncion && ['override', 'final'].includes(this.mirar().texto))
      throw this.fallo(
        noSeLeeAqui(
          '`override` y `final` no se analizan aquí: hablan de la herencia, y el tipo es el mismo.',
        ),
      );
    const bits = !esFuncion && this.claseActual !== null && this.es(':') ? this.bits(marco.id) : null;
    const definicion = esFuncion ? this.definicion() : null;
    const entreParejas = this.es('{') || this.es('(');
    if (definicion === null && entreParejas) {
      const causa = this.porQueNoEsUnValor();
      if (causa !== null) throw causa;
    }
    const conValor = definicion === null && (this.es('=') || entreParejas);
    const inicializador = conValor ? this.inicializador() : null;
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'declarador-completo',
      declarador,
      bits,
      inicializador,
      requisito,
      definicion,
    }));
  }

  /** El valor inicial entre paréntesis o entre llaves, cuando no puede serlo. */
  private porQueNoEsUnValor(): FalloDeSintaxis | null {
    if (this.es('{'))
      return this.lenguaje === 'c'
        ? this.fallo('En C el valor inicial va detrás de un `=`, también cuando son unas llaves.')
        : null;
    const primero = this.mirar(1);
    if (this.es(',', 1)) return this.fallo('Delante de esta `,` falta un parámetro.', primero);
    const nombre = this.medirNombre(1);
    const desconocida = this.plantillaDesconocida(1);
    if (desconocida !== null) return this.fallo(desconocida, primero);
    // `void f(particula p)`: se querían escribir los parámetros, y el primer tipo no se conoce.
    if (nombre?.clase === null) {
      const consejo = consejoDe(primero.texto, this.lenguaje);
      if (consejo !== null) return this.fallo(consejo, primero);
      if (this.lenguaje === 'c' || this.pareceDeclarador(nombre.fin))
        return this.fallo(this.sinDeclarar(nombre.texto), primero);
    }
    if (this.lenguaje === 'cpp') return null;
    const deCpp = consejoDe(primero.texto, 'c');
    return deCpp === null
      ? this.fallo(
          'En C, los paréntesis que van detrás del nombre solo llevan parámetros. El valor inicial va detrás de un `=`.',
        )
      : this.fallo(deCpp, primero);
  }

  /** Los bits de un campo de bits, detrás de los dos puntos. */
  private bits(nodo: IdNodo): Expresion {
    this.consumir();
    const cuantos = this.binaria(1);
    this.paso('bits', nodo);
    return cuantos;
  }

  /**
   * Lo que sigue a una función: su cuerpo, que no se analiza, o `= default`, `= delete`, `= 0`. En un
   * constructor, el cuerpo empieza por los valores de sus miembros: `S() : n(1) { }`.
   */
  private definicion(): Definicion | null {
    if (this.es('{') || (this.lenguaje === 'cpp' && this.es(':'))) {
      const marco = this.abrir();
      while (this.es(':') || this.es(',')) {
        this.consumir();
        const miembro = this.medirNombre(0);
        if (miembro === null) throw this.fallo('Detrás de los `:` van los miembros a los que se da valor.');
        while (this.posicion < miembro.fin) this.consumir();
        if (!this.es('(') && !this.es('{')) {
          throw this.fallo(`Falta el valor de \`${miembro.texto}\`, entre paréntesis o entre llaves.`);
        }
        this.saltarPareja();
      }
      if (!this.es('{')) throw this.fallo('Falta el cuerpo del constructor, entre llaves.');
      this.saltarPareja();
      this.paso('definicion', marco.id);
      return this.cerrar(marco, (base) => ({ ...base, regla: 'definicion', forma: 'cuerpo' }));
    }
    const especial =
      this.es('default', 1) || this.es('delete', 1) || (this.mirar(1).texto === '0' && this.es(';', 2));
    if (!this.es('=') || !especial) return null;
    const marco = this.abrir();
    this.consumir();
    const palabra = this.mirar().texto;
    this.consumir();
    this.paso('definicion', marco.id);
    const forma = palabra === 'default' ? 'default' : palabra === 'delete' ? 'delete' : 'pura';
    return this.cerrar(marco, (base) => ({ ...base, regla: 'definicion', forma }));
  }

  /** Lee sin analizarlo lo que hay entre una pareja (`{…}`, `(…)`, `[…]`), contando las de dentro. */
  private saltarPareja(): void {
    const signo = this.mirar().texto;
    const cierre = CIERRES[signo] ?? ')';
    const abre = this.consumir();
    let profundidad = 1;
    while (profundidad > 0) {
      if (this.alFinal()) this.cerrarPareja(abre);
      if (this.es(signo)) profundidad += 1;
      if (this.es(cierre)) profundidad -= 1;
      this.consumir();
    }
  }

  private inicializador(): Inicializador {
    const marco = this.abrir();
    let forma: Inicializador['forma'] = 'igual';
    const valores: Expresion[] = [];
    if (this.es('=')) {
      this.consumir();
      valores.push(this.es('{') ? this.llaves() : this.asignacion());
    } else if (this.es('{')) {
      forma = 'llaves';
      valores.push(this.llaves());
    } else {
      forma = 'parentesis';
      const abre = this.consumir();
      valores.push(...this.lista(')'));
      this.cerrarPareja(abre);
    }
    this.paso('inicializador', marco.id);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'inicializador', forma, valores }));
  }

  // ─── Especificadores ────────────────────────────────────────────────────────────────────────

  private especificadores(contexto: 'declaracion' | 'parametro' | 'tipo'): Especificador[] {
    const lista: Especificador[] = [];
    let hayTipo = false;
    for (;;) {
      const simbolo = this.mirar();
      const palabra = simbolo.clase === 'palabra' ? simbolo.texto : '';
      let nuevo: Especificador | null = null;
      const anterior = lista.find((uno) => uno.clase === 'calificador' && uno.palabra === palabra);
      if (anterior?.clase === 'calificador' && this.lenguaje === 'cpp') throw this.repetido(anterior.palabra);
      if ((this.es('[') && this.es('[', 1)) || palabra === 'alignas' || palabra === '_Alignas') {
        nuevo = this.atributo();
      } else if (palabra === '_Atomic' && this.es('(', 1)) nuevo = this.decltype();
      else if (CALIFICADORES.has(palabra)) nuevo = this.palabraSuelta('calificador');
      else if (TIPOS_SIMPLES.has(palabra)) nuevo = this.palabraSuelta('tipo');
      else if (ALMACENAMIENTO.has(palabra) || SUELTOS.has(palabra)) {
        if (contexto === 'tipo') {
          throw this.fallo(
            `\`${palabra}\` no puede ir dentro de un tipo: habla del nombre que se declara, y aquí no hay nombre.`,
          );
        }
        nuevo = this.palabraSuelta(ALMACENAMIENTO.has(palabra) ? 'almacenamiento' : 'suelto');
      } else if (palabra === 'auto' && this.autoSinDeducir(hayTipo))
        nuevo = this.palabraSuelta('almacenamiento');
      else if (palabra === 'auto') nuevo = this.marcador(null);
      else if (palabra === 'decltype' || palabra === 'typeof' || palabra === 'typeof_unqual')
        nuevo = this.decltype();
      else if (CLAVES.has(palabra)) nuevo = this.especificadorDeClase();
      else if (palabra === 'typename') nuevo = this.nombreDependiente();
      else if (
        !hayTipo &&
        !this.empiezaConstructor() &&
        (simbolo.clase === 'identificador' || this.es('::'))
      ) {
        nuevo = this.nombreDeTipo();
      }
      if (nuevo === null) break;
      const { clase, id } = nuevo;
      if (!['calificador', 'almacenamiento', 'suelto', 'atributo'].includes(clase)) hayTipo = true;
      lista.push(nuevo);
      this.paso('especificador', id);
    }
    if (lista.length === 0 && !(contexto === 'declaracion' && this.empiezaConstructor())) {
      throw this.fallo(this.porQueNoEsUnTipo());
    }
    return lista;
  }

  private porQueNoEsUnTipo(): string | Motivo {
    const { clase, texto } = this.mirar();
    if (this.es('operator') && this.mirar(1).clase !== 'signo') return SIN_CONVERSIONES;
    if (clase === 'identificador' && this.ambitos.some((ambito) => ambito.get(texto) === 'tipo'))
      return `\`${texto}\` era un tipo, pero más adentro se ha declarado otra cosa con ese nombre y lo tapa.`;
    const consejo =
      clase === 'identificador' && this.buscar(texto) === null ? consejoDe(texto, this.lenguaje) : null;
    const nombre = this.medirNombre(0);
    if (nombre?.clase === null && nombre.texto.startsWith('std::')) return noConoce(nombre.texto);
    return (
      consejo ??
      this.plantillaDesconocida() ??
      'Aquí tiene que empezar un tipo, como `int` o el nombre de una clase.'
    );
  }

  /** `Caja<int> c;` sin que nadie haya declarado `Caja`: se nota por lo que va detrás de los `<…>`. */
  private plantillaDesconocida(adelante = 0): string | Motivo | null {
    let paso = adelante;
    while (this.mirar(paso).clase === 'identificador' && this.es('::', paso + 1)) paso += 2;
    if (this.lenguaje === 'c' || this.mirar(paso).clase !== 'identificador' || !this.es('<', paso + 1))
      return null;
    const nombre = this.texto.slice(this.mirar(adelante).desde, this.mirar(paso).hasta);
    const cierre = this.buscar(nombre) === null ? this.saltarAngulos(paso + 1) : null;
    if (cierre === null) return null;
    if (nombre.startsWith('std::')) return noConoce(nombre);
    return !this.pareceDeclarador(this.posicion + cierre)
      ? null
      : `\`${nombre}\` no está declarado. Se lee como una plantilla porque detrás de los \`<…>\` viene un nombre.`;
  }

  /** En C, `auto` con otro tipo al lado no deduce nada: es una palabra como `static` (§6.7.2 ¶2). */
  private autoSinDeducir(hayTipo: boolean): boolean {
    if (this.lenguaje === 'cpp' || hayTipo) return hayTipo && this.lenguaje === 'c';
    let paso = 1;
    while (
      [CALIFICADORES, ALMACENAMIENTO, SUELTOS].some((lista) => lista.has(this.mirar(paso).texto)) &&
      !this.es('(', paso + 1)
    )
      paso += 1;
    const { clase, texto } = this.mirar(paso);
    if (clase === 'palabra')
      return (
        TIPOS_SIMPLES.has(texto) ||
        CLAVES.has(texto) ||
        ['typeof', 'typeof_unqual', '_Atomic'].includes(texto)
      );
    // En `auto Lado = 3;` se declara `Lado`, aunque fuera sea el nombre de un tipo.
    const nombre = this.medirNombre(paso);
    return nombre?.clase === 'tipo' && !this.es('=', nombre.fin - this.posicion);
  }

  private palabraSuelta(clase: 'calificador' | 'tipo' | 'almacenamiento' | 'suelto'): Especificador {
    const marco = this.abrir();
    let palabra = this.mirar().texto;
    this.consumir();
    if (palabra === '_BitInt') {
      const abre = this.esperar('(', 'Detrás de `_BitInt` va el número de bits entre paréntesis.');
      this.asignacion();
      this.cerrarPareja(abre);
      palabra = this.texto.slice(marco.desde, marco.hasta);
    }
    if (palabra === 'extern' && this.mirar().clase === 'cadena') {
      this.consumir();
      palabra = this.texto.slice(marco.desde, marco.hasta);
      if (this.lenguaje === 'c')
        throw this.fallo(
          `\`${palabra}\` es de C++. Sirve para llamar desde C++ a lo que está compilado como C.`,
        );
      if (this.es('{'))
        throw this.fallo(
          noSeLeeAqui(
            `Un bloque \`${palabra} { … }\` no se analiza aquí. Escríbelo delante de cada declaración.`,
          ),
        );
    }
    if (clase === 'calificador') {
      const cual = calificador(palabra);
      return this.cerrar(marco, (base) => ({ ...base, regla: 'especificador', clase, palabra: cual }));
    }
    return this.cerrar(marco, (base) => ({ ...base, regla: 'especificador', clase, palabra }));
  }

  /** Lee los atributos que haya aquí, y se los queda el nodo que los lleva: `x [[maybe_unused]]`. */
  private leerAtributos(): void {
    while (this.es('[') && this.es('[', 1)) this.leerAtributo();
  }

  private leerAtributo(): void {
    this.consumir();
    this.saltarPareja();
    this.esperar(']', 'Falta el `]]` que cierra el atributo.');
  }

  /** `[[nodiscard]]` o `alignas(16)`: dicen algo del nombre, pero no cambian el tipo. */
  private atributo(): Especificador {
    const marco = this.abrir();
    if (this.es('[')) this.leerAtributo();
    else {
      this.consumir();
      if (!this.es('(')) throw this.fallo('Detrás de `alignas` va la alineación entre paréntesis.');
      this.saltarPareja();
    }
    const texto = this.texto.slice(marco.desde, marco.hasta);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'especificador', clase: 'atributo', texto }));
  }

  /** `auto`, `decltype(auto)` o `std::integral auto`. */
  private marcador(concepto: NombreMedido | null): Especificador {
    const marco = this.abrir();
    if (concepto !== null) while (this.posicion < concepto.fin) this.consumir();
    let forma: 'auto' | 'decltype(auto)' = 'auto';
    if (this.es('decltype')) {
      this.consumir();
      const abre = this.consumir();
      this.consumir();
      this.cerrarPareja(abre);
      forma = 'decltype(auto)';
    } else this.consumir();
    const nombre = concepto?.texto ?? null;
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'especificador',
      clase: 'marcador',
      forma,
      concepto: nombre,
    }));
  }

  private decltype(): Especificador {
    if (this.es('decltype') && this.es('(', 1) && this.es('auto', 2) && this.es(')', 3))
      return this.marcador(null);
    const marco = this.abrir();
    const palabra = this.mirar().texto;
    this.consumir();
    const abre = this.esperar('(', `Detrás de \`${palabra}\` va una expresión entre paréntesis.`);
    let expresion: Expresion | null = null;
    let tipo: IdDeTipo | null = null;
    if (palabra === '_Atomic' || (palabra !== 'decltype' && this.empiezaEspecificador()))
      tipo = this.enSilencio(() => this.idDeTipo());
    else expresion = this.expresion(true);
    this.cerrarPareja(abre);
    if (palabra === 'decltype' && this.es('::'))
      throw this.fallo(
        noSeLeeAqui('Esta mesa no busca un tipo dentro de un `decltype`, como en `decltype(v)::value_type`.'),
      );
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'especificador',
      clase: 'decltype',
      palabra,
      expresion,
      tipo,
    }));
  }

  /** `typename T::value_type`: un nombre que depende de un parámetro de plantilla y que es un tipo. */
  private nombreDependiente(): Especificador {
    const marco = this.abrir();
    this.consumir();
    const desde = this.mirar().desde;
    if (this.es('::')) this.consumir();
    for (;;) {
      if (this.mirar().clase !== 'identificador') {
        throw this.fallo('Detrás de `typename` va un nombre, como `T::value_type`.');
      }
      this.consumir();
      if (this.es('<')) {
        const cierre = this.saltarAngulos(0);
        if (cierre === null) throw this.fallo('Falta el `>` que cierra la lista de argumentos.');
        const fin = this.posicion + cierre;
        while (this.posicion < fin) this.consumir();
      }
      if (!this.es('::')) break;
      this.consumir();
      if (this.es('template')) this.consumir();
    }
    const nombre = this.texto.slice(desde, this.mirar(-1).hasta).replace(/\btemplate\s+/gu, '');
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'especificador',
      clase: 'nombre',
      nombre,
      clave: null,
      dependiente: true,
      bases: [],
      miembros: null,
      enumeradores: null,
      conAmbito: false,
    }));
  }

  /** Un identificador donde va un tipo: un nombre de tipo, un concepto con `auto`, o un nombre desconocido. */
  private nombreDeTipo(): Especificador | null {
    const nombre = this.medirNombre(0);
    if (nombre === null) return null;
    const tras = nombre.fin - this.posicion;
    if (nombre.clase === 'concepto' && (this.es('auto', tras) || this.es('decltype', tras))) {
      return this.marcador(nombre);
    }
    if (nombre.clase === 'tipo' || nombre.clase === 'plantilla') return this.especificadorNombrado(nombre);
    if (nombre.clase !== null || !this.pareceDeclarador(nombre.fin)) return null;
    // De lo que hay en un espacio de nombres que no se ha leído no se puede decir que no esté.
    if (!this.sinLeer.has(nombre.texto.split('::')[0] ?? '')) {
      const { error } = this.fallo(this.sinDeclarar(nombre.texto));
      this.errores.push({ ...error, hasta: this.mirar(tras - 1).hasta });
    }
    return this.especificadorNombrado({ ...nombre, clase: 'tipo' });
  }

  /** En C, `struct S;` no hace que `S` a secas sea un tipo (§6.2.3): hay que escribir `struct` siempre. */
  private sinDeclarar(nombre: string): string | Motivo {
    if (this.lenguaje === 'cpp') {
      if (nombre.startsWith('std::')) return noConoce(nombre);
      return (
        consejoDe(nombre, 'cpp') ??
        `\`${nombre}\` no está declarado. Se lee como un tipo porque detrás viene un declarador; si es una clase, declárala antes (por ejemplo, \`struct ${nombre};\`).`
      );
    }
    const consejo = consejoDe(nombre, this.lenguaje);
    if (consejo !== null) return consejo;
    const clave = ['struct', 'union', 'enum'].find((una) => this.buscar(`${una} ${nombre}`) !== null);
    return clave === undefined
      ? `\`${nombre}\` no está declarado. Si es una estructura, en C se escribe \`struct ${nombre}\`. Si es de la biblioteca, su nombre llega con una cabecera.`
      : `\`${nombre}\` a secas no es un tipo. En C se escribe \`${clave} ${nombre}\`, o se le da nombre antes con \`typedef ${clave} ${nombre} ${nombre};\`.`;
  }

  private especificadorNombrado(medido: NombreMedido): Especificador {
    const marco = this.abrir();
    while (this.posicion < medido.fin) this.consumir();
    if (
      medido.clase === 'plantilla' &&
      !medido.texto.includes('<') &&
      !this.seDeducenSusArgumentos(medido.texto)
    ) {
      if (this.enUnaExpresion && (this.es('(') || this.es('{')))
        throw this.fallo(
          noSeLeeAqui(
            `Esta mesa no deduce los argumentos de una plantilla en medio de una expresión, como en \`${medido.texto}(3)\`.`,
          ),
        );
      throw this.fallo(
        `\`${medido.texto}\` es una plantilla: para usarla como tipo le faltan sus argumentos entre \`<\` y \`>\`, como \`${medido.texto}<int>\`.`,
      );
    }
    const nombre = medido.texto.replace(/\s+/gu, ' ');
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'especificador',
      clase: 'nombre',
      nombre,
      clave: null,
      dependiente: false,
      bases: [],
      miembros: null,
      enumeradores: null,
      conAmbito: false,
    }));
  }

  /** `Caja c(3);`: los argumentos de la plantilla salen del valor inicial ([dcl.type.class.deduct] ¶1). */
  private seDeducenSusArgumentos(plantilla: string): boolean {
    if (this.lenguaje === 'c' || this.claseActual !== null || this.inicioDelParametro !== null) return false;
    if (this.mirar().clase !== 'identificador') return false;
    return (
      ['(', '{', '='].some((signo) => this.es(signo, 1)) ||
      (this.es(';', 1) && this.conTodoPuesto.has(plantilla))
    );
  }

  /** `struct S`, `class C : public B { … }`, `enum E : int { A, B }`. */
  private especificadorDeClase(): Especificador {
    const marco = this.abrir();
    const palabra = this.mirar().texto;
    const clave: ClaveDeClase =
      palabra === 'class' ? 'class' : palabra === 'union' ? 'union' : palabra === 'enum' ? 'enum' : 'struct';
    this.consumir();
    const conAmbito = clave === 'enum' && (this.es('class') || this.es('struct'));
    if (conAmbito && this.lenguaje === 'c' && (this.es('{', 2) || this.es(':', 2)))
      throw this.fallo('`enum class` es de C++: en C los nombres de un `enum` no tienen ámbito propio.');
    if (conAmbito) this.consumir();
    this.leerAtributos();
    const bases: string[] = [];
    let nombre = '';
    if (this.mirar().clase === 'identificador') {
      nombre = this.mirar().texto;
      this.consumir();
      // Con `struct D *d;` dentro de una clase, `D` es de fuera ([dcl.type.elab] ¶3).
      if (this.mirar().texto === 'final' && (this.es('{', 1) || this.es(':', 1))) this.consumir();
      const suyo = this.lenguaje === 'cpp' ? nombre : `${clave} ${nombre}`;
      if (['{', ':', ';'].some((signo) => this.es(signo))) this.declararMiembro(suyo, 'tipo');
      else if (this.buscar(suyo) === null) this.ambitos[0]?.set(suyo, 'tipo');
    }
    if (this.es('<'))
      throw this.fallo(noSeLeeAqui('Las especializaciones de una plantilla de clase no se analizan aquí.'));
    if (this.es(':')) {
      if (this.lenguaje === 'c' && clave !== 'enum')
        throw this.fallo('En C una estructura no hereda de otra.');
      this.consumir();
      if (clave !== 'enum') bases.push(...this.bases());
      while (!this.es('{') && !this.es(';') && !this.alFinal()) this.consumir();
    }
    let miembros: Sentencia[] | null = null;
    let enumeradores: Enumerador[] | null = null;
    if (this.es('{') && clave === 'enum') enumeradores = this.enumeradores(conAmbito);
    else if (this.es('{')) miembros = this.miembros(nombre);
    else if (nombre === '') {
      throw this.fallo(`Detrás de \`${palabra}\` va el nombre de la clase o su definición entre llaves.`);
    }
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'especificador',
      clase: 'nombre',
      nombre,
      clave,
      dependiente: false,
      bases,
      miembros,
      enumeradores,
      conAmbito,
    }));
  }

  /** Las clases de las que hereda: `: public Base, private std::vector<int>`. */
  private bases(): string[] {
    const nombres: string[] = [];
    for (;;) {
      while (['public', 'protected', 'private', 'virtual'].some((una) => this.es(una))) this.consumir();
      const nombre = this.medirNombre(0);
      if (nombre === null) return nombres;
      nombres.push(nombre.texto);
      while (this.posicion < nombre.fin) this.consumir();
      if (!this.es(',')) return nombres;
      this.consumir();
    }
  }

  private enumeradores(conAmbito: boolean): Enumerador[] {
    const abre = this.consumir();
    const enumeradores: Enumerador[] = [];
    while (!this.es('}')) {
      if (this.mirar().clase !== 'identificador')
        throw this.fallo('Dentro de un `enum` van nombres separados por comas.');
      const marco = this.abrir();
      const nombre = this.mirar().texto;
      this.consumir();
      this.leerAtributos();
      let valor: Expresion | null = null;
      if (this.es('=')) {
        this.consumir();
        valor = this.asignacion();
      }
      if (!conAmbito) this.declararMiembro(nombre, 'valor');
      enumeradores.push(this.cerrar(marco, (base) => ({ ...base, regla: 'enumerador', nombre, valor })));
      if (!this.es(',')) break;
      this.consumir();
    }
    this.cerrarPareja(abre);
    return enumeradores;
  }

  private miembros(nombre: string): Sentencia[] {
    const abre = this.consumir();
    this.paso('abre-clase', this.pila.at(-1)?.id ?? null);
    const exterior = this.claseActual;
    this.claseActual = nombre;
    const deFuera = this.plantillaActual;
    if (this.trasTemplate) this.plantillaActual = nombre;
    this.trasTemplate = false;
    // En C, lo que se declara entre las llaves de una estructura queda en el ámbito de fuera (§6.2.1 ¶4).
    if (this.lenguaje === 'cpp') this.ambitos.push(new Map());
    const miembros: Sentencia[] = [];
    try {
      while (!this.es('}')) {
        if (this.alFinal()) this.cerrarPareja(abre);
        const antes = this.posicion;
        if (this.es(';')) {
          this.consumir();
          continue;
        }
        const miembro = this.sentenciaProtegida('}');
        if (miembro !== null) miembros.push(miembro);
        if (this.posicion === antes) this.posicion += 1;
      }
      this.cerrarPareja(abre);
      this.paso('cierra-clase', this.pila.at(-1)?.id ?? null);
      return miembros;
    } finally {
      this.claseActual = exterior;
      this.plantillaActual = deFuera;
      // Desde fuera, lo de dentro se nombra con la clase delante: `S::T::tipo`.
      const declarados =
        (this.lenguaje === 'cpp' ? this.ambitos.pop() : undefined) ?? new Map<string, ClaseDeNombre>();
      for (const [suyo, clase] of declarados) this.declarar(`${nombre}::${suyo}`, clase);
    }
  }

  // ─── Declaradores ───────────────────────────────────────────────────────────────────────────

  /**
   * Un declarador entero. Si `inicializable`, un `(` detrás del nombre puede abrir un inicializador en
   * vez de unos parámetros: si lo que hay dentro puede empezar un parámetro, son parámetros
   * ([dcl.ambig.res] ¶1).
   */
  private declarador(modo: Modo, inicializable = false): Declarador {
    return this.declaradorConPuntero(modo, { inicializable, conRetornoFinal: true });
  }

  private declaradorConPuntero(modo: Modo, opciones: Opciones): Declarador {
    const miembro = this.medirPunteroAMiembro();
    if (this.es('*') || this.es('&') || this.es('&&') || miembro !== null) {
      if (this.lenguaje === 'c' && (this.es('&') || this.es('&&'))) {
        throw this.fallo(
          'En C no hay referencias: `&` solo puede ser aquí el operador «dirección de» o «y bit a bit».',
        );
      }
      return this.prefijo(modo, opciones, miembro);
    }
    return this.declaradorSinPuntero(modo, opciones);
  }

  /** Si `adelante` símbolos más allá empieza `S::*`, cuántos símbolos ocupa y cómo se escribe la clase. */
  private medirPunteroAMiembro(adelante = 0): { cuantos: number; clase: string } | null {
    if (this.lenguaje === 'c') return null;
    let paso = this.es('::', adelante) ? adelante + 1 : adelante;
    while (this.mirar(paso).clase === 'identificador') {
      paso += 1;
      if (this.es('<', paso)) {
        const cierre = this.saltarAngulos(paso);
        if (cierre === null) return null;
        paso = cierre;
      }
      if (!this.es('::', paso)) return null;
      if (this.es('*', paso + 1)) {
        const clase = this.texto.slice(this.mirar(adelante).desde, this.mirar(paso - 1).hasta);
        return { cuantos: paso + 2 - adelante, clase };
      }
      paso += 1;
    }
    return null;
  }

  private prefijo(
    modo: Modo,
    opciones: Opciones,
    miembro: { cuantos: number; clase: string } | null,
  ): Declarador {
    const marco = this.abrir();
    let forma: 'puntero' | 'referencia' | 'miembro' = 'puntero';
    let valor: ValorDeReferencia = 'lvalue';
    if (miembro !== null) {
      const fin = this.posicion + miembro.cuantos;
      while (this.posicion < fin) this.consumir();
      forma = 'miembro';
    } else if (this.es('*')) this.consumir();
    else {
      forma = 'referencia';
      valor = this.es('&&') ? 'rvalue' : 'lvalue';
      this.consumir();
      if (this.esCalificador()) {
        throw this.fallo(
          `Una referencia no puede llevar \`${this.mirar().texto}\` detrás: no es un objeto que pueda cambiar, siempre nombra al mismo ([dcl.ref] ¶1).`,
        );
      }
    }
    this.leerAtributos();
    const calificadores = this.calificadores();
    this.paso('prefijo', marco.id);
    const dentro = this.declaradorConPuntero(modo, {
      inicializable: opciones.inicializable,
      conRetornoFinal: false,
    });
    this.paso('aplica-prefijo', marco.id);
    return this.cerrar(marco, (base): Declarador => {
      if (forma === 'referencia') return { ...base, regla: 'declarador', forma, valor, dentro };
      if (forma === 'miembro') {
        return { ...base, regla: 'declarador', forma, clase: miembro?.clase ?? '', calificadores, dentro };
      }
      return { ...base, regla: 'declarador', forma, calificadores, dentro };
    });
  }

  /** Los calificadores detrás de un `*`: `const`, `volatile` y, en C, `restrict` y `_Atomic`. */
  private calificadores(): Calificador[] {
    const lista: Calificador[] = [];
    while (this.esCalificador()) {
      const cual = calificador(this.mirar().texto);
      // En C repetirlo no hace nada (§6.7.4.1 ¶6); en C++ es un error ([dcl.type.cv] ¶1).
      if (this.lenguaje === 'cpp' && lista.includes(cual)) throw this.repetido(cual);
      lista.push(cual);
      this.consumir();
    }
    return lista;
  }

  private repetido(calificador: Calificador): FalloDeSintaxis {
    return this.fallo(
      `\`${calificador}\` ya está escrito en esta misma capa: en C++ cada calificador va una vez como mucho.`,
    );
  }

  private declaradorSinPuntero(modo: Modo, opciones: Opciones): Declarador {
    let base: Declarador;
    const conNombre =
      this.mirar().clase === 'identificador' ||
      this.es('~') ||
      this.es('operator') ||
      (this.es('...') && this.mirar(1).clase === 'identificador');
    if (this.es('(') && this.esGrupo(modo)) base = this.grupo(modo);
    else if (modo !== 'sin-nombre' && conNombre) {
      base = this.nombreDeclarado(true);
      this.leerAtributos();
    } else if (modo !== 'con-nombre') base = this.hueco();
    else {
      throw this.fallo(this.porQueNoHayNombre());
    }
    return this.sufijos(base, opciones);
  }

  private porQueNoHayNombre(): string {
    const anterior = this.mirar(-1);
    if (this.es('['))
      return 'Aquí falta el nombre que se declara. Los corchetes van detrás de él, como en `int a[3]`.';
    if (anterior.texto === ',' && this.empiezaEspecificador())
      return 'Detrás de la `,` va otro nombre, y todos comparten el tipo del principio. Para declarar algo de otro tipo hace falta terminar con `;` y empezar otra declaración.';
    return anterior.clase === 'signo' && ['*', '&', '&&', '('].includes(anterior.texto)
      ? `Aquí falta el nombre que se declara: detrás de \`${anterior.texto}\` va un nombre o un \`(\`.`
      : 'Aquí falta el nombre que se declara.';
  }

  /** ¿El `(` que hay aquí agrupa un declarador, o abre una lista de parámetros? */
  private esGrupo(modo: Modo): boolean {
    if (modo === 'con-nombre') return true;
    if (this.es(')', 1) || this.es('...', 1) || this.es('this', 1)) return false;
    return this.medirPunteroAMiembro(1) !== null || !this.empiezaEspecificador(1);
  }

  private grupo(modo: Modo): Declarador {
    const marco = this.abrir();
    const abre = this.consumir();
    this.paso('abre-grupo', marco.id);
    // Dentro de unos paréntesis, `...` no puede ser el final de la lista de parámetros.
    const fuera = this.inicioDelParametro;
    this.inicioDelParametro = null;
    const dentro = this.declaradorConPuntero(modo, { inicializable: false, conRetornoFinal: false });
    this.inicioDelParametro = fuera;
    this.cerrarPareja(abre);
    this.paso('cierra-grupo', marco.id);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'declarador', forma: 'parentesis', dentro }));
  }

  private nombreDeclarado(conPaquete: boolean): DeclaradorNombre {
    const marco = this.abrir();
    const paquete = conPaquete && this.es('...');
    if (paquete) this.consumir();
    let nombre: string;
    if (this.es('~')) {
      this.consumir();
      if (this.mirar().clase !== 'identificador') {
        throw this.fallo('Detrás de `~` va el nombre de la clase: así se declara su destructor.');
      }
      nombre = `~${this.mirar().texto}`;
      this.consumir();
    } else if (this.es('operator')) {
      this.consumir();
      const simbolo = this.mirar();
      if (simbolo.clase !== 'signo' && simbolo.texto !== 'new' && simbolo.texto !== 'delete') {
        throw this.fallo(
          simbolo.clase === 'cadena'
            ? noSeLeeAqui('Los operadores de literal, como `operator""_km`, no se analizan aquí.')
            : SIN_CONVERSIONES,
        );
      }
      if (NUNCA_OPERADOR.has(simbolo.texto)) throw this.fallo('Detrás de `operator` va el operador.');
      this.consumir();
      nombre = `operator${simbolo.texto}`;
      if ((simbolo.texto === '(' && this.es(')')) || (simbolo.texto === '[' && this.es(']'))) {
        nombre += this.mirar().texto;
        this.consumir();
      }
    } else {
      const simbolo = this.mirar();
      if (simbolo.clase !== 'identificador') throw this.fallo('Aquí va el nombre que se declara.');
      this.consumir();
      for (;;) {
        // `Caja<T>::vaciar`: los argumentos solo van en un nombre que lleva detrás otro.
        const angulos = this.es('<') ? (this.saltarAngulos(0) ?? 0) : 0;
        const sigue = this.mirar(angulos + 1).clase === 'identificador' || this.es('~', angulos + 1);
        if (!this.es('::', angulos) || !sigue) break;
        for (let faltan = angulos + 1; faltan > 0; faltan -= 1) this.consumir();
        if (this.es('~')) this.consumir();
        this.consumir();
      }
      nombre = this.texto.slice(simbolo.desde, this.mirar(-1).hasta).replace(/\s+/gu, '');
    }
    this.paso('nombre', marco.id);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'declarador', forma: 'nombre', nombre, paquete }));
  }

  /** ¿Nombra el tipo de este parámetro algún paquete, o contiene `auto`? Solo entonces `...` lo expande. */
  private hayPaquete(): boolean {
    if (this.inicioDelParametro === null) return true;
    return this.simbolos
      .slice(this.inicioDelParametro, this.posicion)
      .some(({ texto }) => texto === 'auto' || this.paquetes.has(texto));
  }

  private hueco(): Declarador {
    const marco = this.abrir();
    // Pegado a lo anterior y no a lo que sigue, que ya es de otro nodo.
    marco.desde = this.mirar(-1).hasta;
    marco.hasta = marco.desde;
    // En `f(int...)` no hay paquete que repartir: es `f(int, ...)` escrito sin la coma ([dcl.fct] ¶26).
    const paquete = this.es('...') && this.hayPaquete();
    if (paquete) this.consumir();
    this.paso('hueco', marco.id);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'declarador', forma: 'hueco', paquete }));
  }

  private sufijos(inicial: Declarador, opciones: Opciones): Declarador {
    let actual = inicial;
    for (;;) {
      if (this.es('[') && !this.es('[', 1)) actual = this.array(actual);
      else if (this.es('(') && (!opciones.inicializable || this.esListaDeParametros())) {
        const funcion = this.funcion(actual, opciones.conRetornoFinal);
        actual = funcion;
        if (funcion.retornoFinal !== null) return actual;
      } else return actual;
    }
  }

  /**
   * ¿Puede empezar un parámetro detrás de este `(`? Un tipo, `)`, `...` o `this`. En `S x(S{1});` hay un tipo, y
   * con él se hace un valor: eso ya no puede ser un parámetro ([dcl.ambig.res] ¶1).
   */
  private esListaDeParametros(): boolean {
    if (this.es(')', 1) || this.es('...', 1) || this.es('this', 1)) return true;
    if (this.mirar(1).clase === 'fin') return true;
    if (this.lenguaje === 'cpp' && this.haceUnValor(1, 'admite')) return false;
    return this.medirPunteroAMiembro(1) === null && this.empiezaEspecificador(1);
  }

  private array(dentro: Declarador): Declarador {
    const marco = this.abrir();
    const abre = this.consumir();
    const calificadores: Calificador[] = [];
    let estatico = false;
    let variable = false;
    let limite: Expresion | null = null;
    if (this.lenguaje === 'c') {
      for (;;) {
        if (this.es('static')) {
          this.consumir();
          estatico = true;
        } else if (this.esCalificador()) {
          calificadores.push(...this.calificadores());
        } else break;
      }
      if (this.es('*') && this.es(']', 1)) {
        if (estatico)
          throw this.fallo('Detrás de `static` va un número, y `*` dice justo que el tamaño no se da.');
        this.consumir();
        variable = true;
      }
      if (estatico && this.es(']'))
        throw this.fallo('Detrás de `static` va cuántos elementos habrá como mínimo.');
    } else if (this.es('static') || this.esCalificador()) {
      throw this.fallo(
        `\`${this.mirar().texto}\` entre los corchetes es de C. En C++ ahí solo va el tamaño.`,
      );
    }
    if (!this.es(']') && !variable) limite = this.asignacion();
    this.cerrarPareja(abre);
    this.leerAtributos();
    this.paso('array', marco.id);
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'declarador',
      forma: 'array',
      limite,
      calificadores,
      estatico,
      variable,
      dentro,
    }));
  }

  private funcion(dentro: Declarador, conRetornoFinal: boolean): DeclaradorFuncion {
    const marco = this.abrir();
    const abre = this.consumir();
    this.paso('abre-parametros', marco.id);
    const parametros: Parametro[] = [];
    let variadica = false;
    let conVoid = false;
    this.ambitos.push(new Map());
    try {
      if (this.es('void') && this.es(')', 1)) {
        this.consumir();
        conVoid = true;
      }
      while (!this.es(')') && !conVoid && this.mirar().clase !== 'fin') {
        if (this.es('...')) {
          this.consumir();
          variadica = true;
          break;
        }
        parametros.push(this.parametro());
        if (this.lenguaje === 'c' && this.es('...'))
          throw this.fallo('En C, delante de `...` va una coma: `int f(int a, ...)`.');
        if (this.es('...')) {
          this.consumir();
          variadica = true;
          break;
        }
        if (!this.es(',')) break;
        this.consumir();
        this.paso('separador', marco.id);
        if (this.es(')')) throw this.fallo('Detrás de la última `,` falta un parámetro.');
      }
      this.cerrarPareja(abre);
      const { calificadores, referencia, noexcept } = this.calificadoresDeFuncion();
      this.paso('cierra-parametros', marco.id);
      let retornoFinal: IdDeTipo | null = null;
      if (this.lenguaje === 'cpp' && this.es('->')) {
        if (!conRetornoFinal) {
          throw this.fallo(
            'El retorno final (`->`) solo puede ir tras los parámetros de lo que se declara, sin `*` ni `&` delante ni paréntesis alrededor.',
          );
        }
        this.consumir();
        this.paso('retorno-final', marco.id);
        retornoFinal = this.idDeTipo();
      }
      return this.cerrar(marco, (base) => ({
        ...base,
        regla: 'declarador',
        forma: 'funcion',
        parametros,
        variadica,
        conVoid,
        calificadores,
        referencia,
        noexcept,
        retornoFinal,
        dentro,
      }));
    } finally {
      this.ambitos.pop();
    }
  }

  private calificadoresDeFuncion(): {
    calificadores: Calificador[];
    referencia: ValorDeReferencia | null;
    noexcept: Noexcept | null;
  } {
    if (this.lenguaje === 'c') return { calificadores: [], referencia: null, noexcept: null };
    const calificadores = this.calificadores();
    let referencia: ValorDeReferencia | null = null;
    if (this.es('&') || this.es('&&')) {
      referencia = this.es('&&') ? 'rvalue' : 'lvalue';
      this.consumir();
    }
    let noexcept: Noexcept | null = null;
    if (this.es('noexcept')) {
      const desde = this.mirar().desde;
      this.consumir();
      let noLanza: boolean | null = true;
      if (this.es('(')) {
        const abre = this.consumir();
        const condicion = this.expresion(false);
        this.cerrarPareja(abre);
        noLanza =
          condicion.clase === 'literal' && condicion.forma === 'booleano' ? condicion.texto === 'true' : null;
      }
      noexcept = { escrito: this.texto.slice(desde, this.mirar(-1).hasta), noLanza };
    } else if (this.es('throw')) {
      throw this.fallo('`throw()` detrás de una función se quitó en C++20: hoy se escribe `noexcept`.');
    }
    this.leerAtributos();
    return { calificadores, referencia, noexcept };
  }

  private parametro(dePlantilla = false): Parametro {
    const marco = this.abrir();
    const fuera = this.inicioDelParametro;
    this.inicioDelParametro = dePlantilla ? null : this.posicion;
    const esObjeto = this.lenguaje === 'cpp' && this.es('this');
    if (esObjeto) this.consumir();
    const especificadores = this.especificadores('parametro');
    const declarador = this.declarador('cualquiera');
    if (esPaquete(declarador) && !this.hayPaquete()) {
      const puntos = this.simbolos.find(({ texto, desde }) => texto === '...' && desde > marco.desde);
      throw this.fallo(
        this.lenguaje === 'c'
          ? 'En C, `...` va solo y al final, sin ningún tipo: `int f(int a, ...)`.'
          : 'Aquí `...` reparte un paquete de la plantilla, y este tipo no nombra ninguno.',
        puntos,
      );
    }
    this.inicioDelParametro = fuera;
    const nombre = nombreDe(declarador);
    if (nombre !== null) this.declarar(nombre.nombre, 'valor');
    this.paso('fin-de-declarador', marco.id);
    let porDefecto: Expresion | null = null;
    if (this.es('=')) {
      if (esPaquete(declarador)) {
        throw this.fallo(
          'Un paquete no lleva valor por omisión: puede quedarse vacío ([dcl.fct.default] ¶3).',
        );
      }
      if (this.lenguaje === 'c') {
        throw this.fallo('En C un parámetro no tiene valor por omisión: quien llama da siempre todos.');
      }
      this.consumir();
      porDefecto = this.es('{') ? this.llaves() : this.asignacion();
      this.paso('inicializador', marco.id);
    }
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'parametro',
      esObjeto,
      especificadores,
      declarador,
      porDefecto,
    }));
  }

  /** Un tipo sin nombre: especificadores y un declarador abstracto ([dcl.name]). */
  private idDeTipo(): IdDeTipo {
    const marco = this.abrir();
    const especificadores = this.especificadores('tipo');
    const declarador = this.declarador('sin-nombre');
    this.paso('fin-de-declarador', marco.id);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'id-de-tipo', especificadores, declarador }));
  }

  // ─── Expresiones ────────────────────────────────────────────────────────────────────────────

  private expresion(conComa: boolean): Expresion {
    let izquierda = this.asignacion();
    while (conComa && this.es(',')) {
      const marco = this.abrir();
      this.consumir();
      const derecha = this.asignacion();
      const anterior = izquierda;
      izquierda = this.cerrar(marco, (base) => ({
        ...base,
        regla: 'expresion',
        clase: 'binaria',
        operador: ',',
        izquierda: anterior,
        derecha,
      }));
    }
    return izquierda;
  }

  private asignacion(): Expresion {
    const condicion = this.binaria(1);
    if (this.es('?')) {
      const marco = this.abrir();
      this.consumir();
      const siEs = this.expresion(true);
      this.esperar(':', 'Falta el `:` del operador `?:`.');
      const siNo = this.asignacion();
      return this.cerrar(marco, (base) => ({
        ...base,
        regla: 'expresion',
        clase: 'condicional',
        condicion,
        siEs,
        siNo,
      }));
    }
    const operador = this.mirar().texto;
    if (this.mirar().clase === 'signo' && ASIGNACIONES.has(operador)) {
      const marco = this.abrir();
      this.consumir();
      const derecha = this.asignacion();
      return this.cerrar(marco, (base) => ({
        ...base,
        regla: 'expresion',
        clase: 'binaria',
        operador,
        izquierda: condicion,
        derecha,
      }));
    }
    return condicion;
  }

  private binaria(minima: number): Expresion {
    let izquierda = this.unaria();
    for (;;) {
      const operador = this.mirar().texto;
      const precedencia = this.mirar().clase === 'signo' ? PRECEDENCIA[operador] : undefined;
      if (precedencia === undefined || precedencia < minima) return izquierda;
      if (this.dentroDeAngulos && (operador === '>' || operador === '>>')) return izquierda;
      const marco = this.abrir();
      this.consumir();
      const derecha = this.binaria(precedencia + 1);
      const anterior = izquierda;
      izquierda = this.cerrar(marco, (base) => ({
        ...base,
        regla: 'expresion',
        clase: 'binaria',
        operador,
        izquierda: anterior,
        derecha,
      }));
    }
  }

  private unaria(): Expresion {
    const operador = this.mirar().texto;
    if (this.mirar().clase === 'signo' && UNARIOS.has(operador)) {
      const marco = this.abrir();
      this.consumir();
      const operando = this.unaria();
      return this.cerrar(marco, (base) => ({
        ...base,
        regla: 'expresion',
        clase: 'unaria',
        operador,
        operando,
      }));
    }
    if (
      this.mirar().clase === 'palabra' &&
      ['sizeof', 'alignof', '_Alignof', 'noexcept'].includes(operador)
    ) {
      const marco = this.abrir();
      this.consumir();
      if (operador === 'sizeof' && this.es('...')) {
        this.consumir();
        const abre = this.esperar('(', 'Detrás de `sizeof...` va el nombre de un paquete entre paréntesis.');
        const paquete = this.mirar().texto;
        if (!this.paquetes.has(paquete))
          throw this.fallo('`sizeof...` cuenta lo que hay en un paquete, y esto no lo es.');
        const operando = this.nombreEnExpresion(this.posicion + 1, paquete);
        this.cerrarPareja(abre);
        return this.cerrar(marco, (base) => ({
          ...base,
          regla: 'expresion',
          clase: 'unaria',
          operador: 'sizeof...',
          operando,
        }));
      }
      // `sizeof (int){3}`: en C, el tamaño de un literal compuesto.
      const deLiteral = this.lenguaje === 'c' && this.detrasDelParentesis()?.texto === '{';
      const deTipo =
        this.es('(') && this.empiezaEspecificador(1) && !deLiteral && !this.haceUnValor(1, 'prohibe');
      if (operador !== 'noexcept' && deTipo) {
        const abre = this.consumir();
        const tipo = this.enSilencio(() => this.idDeTipo());
        this.cerrarPareja(abre);
        return this.cerrar(marco, (base) => ({
          ...base,
          regla: 'expresion',
          clase: 'de-tipo',
          operador,
          tipo,
        }));
      }
      const operando = this.unaria();
      return this.cerrar(marco, (base) => ({
        ...base,
        regla: 'expresion',
        clase: 'unaria',
        operador,
        operando,
      }));
    }
    if (this.es('(') && this.esMoldeDeC()) return this.moldeDeC();
    return this.sufija(this.primaria());
  }

  /** ¿Es `(tipo) valor`? Lo es si entre paréntesis hay un tipo y detrás empieza un operando. */
  private esMoldeDeC(): boolean {
    if (!this.empiezaEspecificador(1) || this.haceUnValor(1, 'prohibe')) return false;
    const detras = this.detrasDelParentesis();
    if (detras === null || detras.clase === 'fin') return false;
    if (detras.clase !== 'signo') return true;
    return EMPIEZAN_OPERANDO.has(detras.texto) && !(detras.texto === '{' && this.lenguaje === 'cpp');
  }

  /** El símbolo que hay detrás del paréntesis que se abre aquí, o `null` si no se cierra. */
  private detrasDelParentesis(): Simbolo | null {
    let profundidad = 0;
    for (let paso = 0; ; paso += 1) {
      const simbolo = this.mirar(paso);
      if (simbolo.clase === 'fin') return null;
      if (this.es('(', paso)) profundidad += 1;
      if (this.es(')', paso)) profundidad -= 1;
      if (profundidad === 0) return this.mirar(paso + 1);
    }
  }

  private moldeDeC(): Expresion {
    const marco = this.abrir();
    const abre = this.consumir();
    const tipo = this.enSilencio(() => this.idDeTipo());
    this.cerrarPareja(abre);
    const operando = this.unaria();
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'expresion',
      clase: 'molde',
      operador: '(tipo)',
      tipo,
      operando,
    }));
  }

  private sufija(inicial: Expresion): Expresion {
    let actual = inicial;
    for (;;) {
      const anterior = actual;
      if (this.es('(')) {
        const marco = this.abrir();
        const abre = this.consumir();
        const argumentos = this.lista(')');
        this.cerrarPareja(abre);
        actual = this.cerrar(marco, (base) => ({
          ...base,
          regla: 'expresion',
          clase: 'llamada',
          funcion: anterior,
          argumentos,
        }));
      } else if (this.es('[') && !this.es('[', 1)) {
        const marco = this.abrir();
        const abre = this.consumir();
        const angulos = this.dentroDeAngulos;
        this.dentroDeAngulos = false;
        const indice = this.expresion(true);
        this.dentroDeAngulos = angulos;
        this.cerrarPareja(abre);
        actual = this.cerrar(marco, (base) => ({
          ...base,
          regla: 'expresion',
          clase: 'indice',
          array: anterior,
          indice,
        }));
      } else if (this.es('.') || this.es('->')) {
        const marco = this.abrir();
        const operador = this.mirar().texto;
        this.consumir();
        const conApellido = this.es('::') || this.es('::', 1) || this.es('~') || this.es('operator');
        if (conApellido && this.lenguaje === 'cpp')
          throw this.fallo(
            noSeLeeAqui(
              `Los miembros llamados por su nombre completo, como \`a${operador}S::n\`, \`a${operador}~S()\` o \`a${operador}operator=(b)\`, aquí no se leen.`,
            ),
          );
        if (this.mirar().clase !== 'identificador')
          throw this.fallo(`Detrás de \`${operador}\` va el nombre de un miembro.`);
        const miembro = this.mirar().texto;
        this.consumir();
        actual = this.cerrar(marco, (base) => ({
          ...base,
          regla: 'expresion',
          clase: 'acceso',
          operador,
          objeto: anterior,
          miembro,
        }));
      } else if (this.es('++') || this.es('--')) {
        const marco = this.abrir();
        const operador = this.mirar().texto;
        this.consumir();
        actual = this.cerrar(marco, (base) => ({
          ...base,
          regla: 'expresion',
          clase: 'sufija',
          operador,
          operando: anterior,
        }));
      } else return actual;
    }
  }

  /** Expresiones separadas por comas hasta `cierre`, sin leerlo. */
  private lista(cierre: string): Expresion[] {
    const elementos: Expresion[] = [];
    const angulos = this.dentroDeAngulos;
    this.dentroDeAngulos = false;
    while (!this.es(cierre)) {
      let elemento: Expresion;
      if (cierre === '}' && this.empiezaDesignado()) elemento = this.designada();
      else elemento = this.es('{') ? this.llaves() : this.asignacion();
      elementos.push(this.es('...') ? this.expansion(elemento) : elemento);
      if (!this.es(',')) break;
      this.consumir();
      // Entre llaves la última `,` puede quedarse suelta, y entre paréntesis no.
      if (cierre === ')' && this.es(cierre)) throw this.fallo('Detrás de la última `,` falta un argumento.');
    }
    this.dentroDeAngulos = angulos;
    return elementos;
  }

  /** `args...`: un paquete que se expande. */
  private expansion(patron: Expresion): Expresion {
    const marco = this.abrir();
    this.consumir();
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'expresion',
      clase: 'sufija',
      operador: '...',
      operando: patron,
    }));
  }

  private primaria(): Expresion {
    const simbolo = this.mirar();
    if (simbolo.clase === 'numero' || simbolo.clase === 'cadena' || simbolo.clase === 'caracter')
      return this.literal();
    if (simbolo.clase === 'palabra' && ['true', 'false', 'nullptr'].includes(simbolo.texto))
      return this.literal();
    if (this.es('(')) {
      const marco = this.abrir();
      const abre = this.consumir();
      const angulos = this.dentroDeAngulos;
      this.dentroDeAngulos = false;
      const dentro = this.expresion(true);
      this.dentroDeAngulos = angulos;
      this.cerrarPareja(abre);
      return this.cerrar(marco, (base) => ({ ...base, regla: 'expresion', clase: 'parentesis', dentro }));
    }
    if (this.es('{')) return this.llaves();
    if (this.es('...') && this.paquetes.size > 0)
      throw this.fallo(noSeLeeAqui('Las expresiones de pliegue, como `(ts + ...)`, no se analizan aquí.'));
    if (this.es('requires')) return this.enSilencio(() => this.requiere());
    if (this.es('[')) return this.opaca();
    if (this.es('this')) return this.nombreEnExpresion(this.posicion + 1, 'this');
    if (simbolo.clase === 'palabra' && MOLDES.has(simbolo.texto)) return this.moldeConNombre();
    if (simbolo.clase === 'palabra' && NO_ANALIZADAS.has(simbolo.texto)) {
      throw this.fallo(
        noSeLeeAqui(
          `\`${simbolo.texto}\` no se analiza aquí: el laboratorio lee declaraciones y expresiones sencillas.`,
        ),
      );
    }
    const nombre = this.medirNombre(0);
    const esTipo =
      nombre === null ? this.empiezaEspecificador() : nombre.clase === 'tipo' || nombre.clase === 'plantilla';
    if (esTipo) return this.construccion();
    // `std::three_way_comparable<T>`: si no se conoce el nombre, ese `<` no se sabe qué es.
    if (
      nombre?.clase === null &&
      nombre.texto.startsWith('std::') &&
      this.simbolos[nombre.fin]?.texto === '<'
    )
      throw this.fallo(noConoce(nombre.texto));
    if (nombre !== null) return this.nombreEnExpresion(nombre.fin, nombre.texto);
    throw this.fallo(
      simbolo.clase === 'fin'
        ? 'El texto se acaba antes de tiempo: falta un valor.'
        : `Aquí va un valor, y \`${simbolo.texto}\` no puede empezar uno.`,
    );
  }

  private literal(): Expresion {
    const marco = this.abrir();
    const simbolo = this.mirar();
    this.consumir();
    let texto = simbolo.texto;
    while (simbolo.clase === 'cadena' && this.mirar().clase === 'cadena') {
      texto += ` ${this.mirar().texto}`;
      this.consumir();
    }
    const hexadecimal = /^0[xX]/u.test(simbolo.texto);
    const real = hexadecimal ? /[pP]/u.test(simbolo.texto) : /[.eE]/u.test(simbolo.texto);
    const forma =
      simbolo.clase === 'cadena'
        ? 'cadena'
        : simbolo.clase === 'caracter'
          ? 'caracter'
          : simbolo.texto === 'nullptr'
            ? 'nulo'
            : simbolo.clase === 'palabra'
              ? 'booleano'
              : real
                ? 'real'
                : 'entero';
    return this.cerrar(marco, (base) => ({ ...base, regla: 'expresion', clase: 'literal', texto, forma }));
  }

  /** Un nombre que acaba en la posición absoluta `fin`. */
  private nombreEnExpresion(fin: number, nombre: string): Expresion {
    const marco = this.abrir();
    while (this.posicion < fin) this.consumir();
    return this.cerrar(marco, (base) => ({ ...base, regla: 'expresion', clase: 'nombre', nombre }));
  }

  private llaves(): Expresion {
    const marco = this.abrir();
    const abre = this.consumir();
    const elementos = this.lista('}');
    this.cerrarPareja(abre);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'expresion', clase: 'llaves', elementos }));
  }

  /** ¿Hay aquí un `[2] = …` o un `.x = …`? Una lambda también empieza por `[`, y no lleva el `=`. */
  private empiezaDesignado(): boolean {
    if (this.es('.')) return true;
    return this.es('[') && this.simbolos[this.trasLosCorchetes()]?.texto === '=';
  }

  /** La posición de lo que hay detrás de los `[…]` y los `.x` seguidos que empiezan aquí. */
  private trasLosCorchetes(): number {
    let abiertos = 0;
    let en = this.posicion;
    for (; en < this.simbolos.length; en += 1) {
      const { texto } = this.simbolos[en] ?? { texto: '' };
      const anterior = this.simbolos[en - 1]?.texto;
      if (texto === '[') abiertos += 1;
      else if (texto === ']') abiertos -= 1;
      else if (abiertos === 0 && texto !== '.' && anterior !== '.') break;
    }
    return en;
  }

  /** `[2] = 5`, `.x = 1` o los dos seguidos, como `[2].x = 1`. */
  private designada(): Expresion {
    const marco = this.abrir();
    let indice: Expresion | null = null;
    let miembro: string | null = null;
    if (this.es('[')) {
      if (this.lenguaje === 'cpp')
        throw this.fallo(
          'Decir entre corchetes a qué elemento va cada valor es de C: en C++ van en su orden.',
        );
      const abre = this.consumir();
      indice = this.asignacion();
      if (this.es('...'))
        throw this.fallo(
          'Dar el mismo valor a varios elementos con `...` no está en la norma: lo añade GCC.',
        );
      this.cerrarPareja(abre);
    } else {
      this.consumir();
      if (this.mirar().clase !== 'identificador')
        throw this.fallo('Detrás de `.` va el nombre de un miembro.');
      miembro = this.mirar().texto;
      this.consumir();
    }
    let valor: Expresion;
    if (this.es('[') || this.es('.')) valor = this.designada();
    else {
      this.esperar('=', 'Falta el `=` que da el valor a ese miembro.');
      valor = this.es('{') ? this.llaves() : this.asignacion();
    }
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'expresion',
      clase: 'designada',
      indice,
      miembro,
      valor,
    }));
  }

  /** `int(3)`, `S{1, 2}`: un tipo seguido de sus argumentos. */
  private construccion(): Expresion {
    const marco = this.abrir();
    const tipo = this.enSilencio(() => this.elQueSeConstruye());
    const llaves = this.es('{');
    if (!llaves && !this.es('(')) {
      const nombre = /^std::[\w:]+/u.exec(this.texto.slice(marco.desde).trimStart())?.[0];
      if (nombre !== undefined && nombreDeLaBiblioteca(nombre, this.lenguaje) === null)
        throw this.fallo(noConoce(nombre));
      throw this.fallo('Aquí va un valor, y lo que hay es un tipo: le falta detrás un `(` o una `{`.');
    }
    const abre = this.consumir();
    const argumentos = this.lista(llaves ? '}' : ')');
    this.cerrarPareja(abre);
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'expresion',
      clase: 'construccion',
      tipo,
      argumentos,
      llaves,
    }));
  }

  private elQueSeConstruye(): IdDeTipo {
    const fuera = this.enUnaExpresion;
    this.enUnaExpresion = true;
    try {
      return this.idDeTipoSinDeclarador();
    } finally {
      this.enUnaExpresion = fuera;
    }
  }

  private idDeTipoSinDeclarador(): IdDeTipo {
    const marco = this.abrir();
    const especificadores = this.especificadores('tipo');
    const declarador = this.hueco();
    return this.cerrar(marco, (base) => ({ ...base, regla: 'id-de-tipo', especificadores, declarador }));
  }

  /** `static_cast<T>(e)` y sus hermanos. */
  private moldeConNombre(): Expresion {
    const marco = this.abrir();
    const operador = this.mirar().texto;
    this.consumir();
    const abreAngulo = this.esperar('<', `Detrás de \`${operador}\` va el tipo entre \`<\` y \`>\`.`);
    const angulos = this.dentroDeAngulos;
    this.dentroDeAngulos = true;
    const tipo = this.enSilencio(() => this.idDeTipo());
    this.dentroDeAngulos = angulos;
    this.cerrarPareja(abreAngulo);
    const abre = this.esperar('(', `Detrás de \`${operador}<…>\` va el valor entre paréntesis.`);
    const operando = this.expresion(true);
    this.cerrarPareja(abre);
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'expresion',
      clase: 'molde',
      operador,
      tipo,
      operando,
    }));
  }

  /** `requires (T a, T b) { a + b; { *a } -> std::integral; }` ([expr.prim.req]). */
  private requiere(): Expresion {
    const marco = this.abrir();
    this.consumir();
    const angulos = this.dentroDeAngulos;
    this.dentroDeAngulos = false;
    this.ambitos.push(new Map());
    try {
      const parametros: Parametro[] = [];
      if (this.es('(')) {
        const abre = this.consumir();
        while (!this.es(')') && this.mirar().clase !== 'fin') {
          parametros.push(this.parametro());
          if (!this.es(',')) break;
          this.consumir();
        }
        this.cerrarPareja(abre);
      }
      const abre = this.esperar('{', 'Detrás de `requires` va, entre `{` y `}`, lo que se pide.');
      const requisitos: Requisito[] = [];
      while (!this.es('}') && this.mirar().clase !== 'fin') requisitos.push(this.requisito());
      if (requisitos.length === 0) throw this.fallo('Un `requires` tiene que pedir al menos una cosa.');
      this.cerrarPareja(abre);
      return this.cerrar(marco, (base) => ({
        ...base,
        regla: 'expresion',
        clase: 'requiere',
        parametros,
        requisitos,
      }));
    } finally {
      this.dentroDeAngulos = angulos;
      this.ambitos.pop();
    }
  }

  private requisito(): Requisito {
    const marco = this.abrir();
    let forma: Requisito['forma'] = 'simple';
    let expresion: Expresion | null = null;
    let tipo: IdDeTipo | null = null;
    let noLanza = false;
    let concepto: string | null = null;
    if (this.es('typename')) {
      forma = 'tipo';
      tipo = this.idDeTipo();
    } else if (this.es('requires')) {
      forma = 'anidado';
      this.consumir();
      expresion = this.expresionDeRequisito();
    } else if (this.es('{')) {
      forma = 'compuesto';
      const abre = this.consumir();
      expresion = this.expresion(true);
      this.cerrarPareja(abre);
      if (this.es('noexcept')) {
        this.consumir();
        noLanza = true;
      }
      if (this.es('->')) {
        this.consumir();
        const medido = this.medirNombre(0);
        if (medido?.clase !== 'concepto')
          throw this.fallo('Detrás de `->` va aquí un concepto, como `std::same_as<int>`, y no un tipo.');
        while (this.posicion < medido.fin) this.consumir();
        concepto = medido.texto;
      }
    } else expresion = this.expresion(true);
    this.esperar(';', 'Cada cosa que pide un `requires` termina en `;`.');
    return this.cerrar(marco, (base) => ({
      ...base,
      regla: 'requisito',
      forma,
      expresion,
      tipo,
      noLanza,
      concepto,
    }));
  }

  /** Lee sin desmontar una lambda, con los paréntesis y llaves que lleve. */
  private opaca(): Expresion {
    const marco = this.abrir();
    this.saltarPareja();
    while (this.es('(') || this.es('{') || this.es('mutable') || this.es('->') || this.es('noexcept')) {
      if (this.es('(') || this.es('{')) this.saltarPareja();
      else if (this.es('->')) {
        this.consumir();
        this.enSilencio(() => this.idDeTipo());
      } else this.consumir();
      if (this.mirar(-1).texto === '}') break;
    }
    const texto = this.texto.slice(marco.desde, marco.hasta);
    return this.cerrar(marco, (base) => ({ ...base, regla: 'expresion', clase: 'opaca', texto }));
  }

  /** La condición de un `requires`: conceptos y expresiones primarias unidas por `&&` y `||` ([temp.pre] ¶9). */
  private expresionDeRequisito(): Expresion {
    return this.binaria(PRECEDENCIA['||'] ?? 1);
  }
}

/** ¿Lleva `...` el nombre de este declarador, o el hueco donde iría? */
export function esPaquete(declarador: Declarador): boolean {
  if (declarador.forma === 'nombre' || declarador.forma === 'hueco') return declarador.paquete;
  return esPaquete(declarador.dentro);
}

/** ¿Es una función lo que se declara? Lo es si la capa pegada al nombre es de función: `int *f()`, no `int (*f)()`. */
function declaraFuncion(declarador: Declarador): boolean {
  let actual = declarador;
  let pegada: Declarador['forma'] = 'nombre';
  while (actual.forma !== 'nombre' && actual.forma !== 'hueco') {
    if (actual.forma !== 'parentesis') pegada = actual.forma;
    actual = actual.dentro;
  }
  return pegada === 'funcion';
}

/** El nombre que declara un declarador, o `null` si es abstracto. */
export function nombreDe(declarador: Declarador): DeclaradorNombre | null {
  switch (declarador.forma) {
    case 'nombre':
      return declarador;
    case 'hueco':
      return null;
    case 'parentesis':
    case 'puntero':
    case 'referencia':
    case 'miembro':
    case 'array':
    case 'funcion':
      return nombreDe(declarador.dentro);
  }
}

/** Analiza un texto con una o varias declaraciones. Nunca lanza: lo que no encaja va a `errores`. */
export function analizar(texto: string, lenguaje: Lenguaje = 'cpp'): Analisis {
  const analizador = new Analizador(texto, lenguaje);
  const sentencias = analizador.unidad();
  return {
    texto,
    lenguaje,
    simbolos: analizador.simbolos,
    sentencias,
    nodos: analizador.nodos,
    padres: analizador.padres,
    momentos: analizador.momentos,
    abiertos: analizador.abiertos,
    duenoDe: analizador.duenoDe,
    pasos: analizador.pasos,
    errores: analizador.errores,
    fallos: analizador.fallos,
  };
}
