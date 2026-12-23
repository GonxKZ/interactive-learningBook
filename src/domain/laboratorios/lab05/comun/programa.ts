/**
 * Un programa pequeño de C++ ejecutado objeto a objeto: qué nace, de qué se copia, de qué se mueve y cuándo
 * muere cada cosa.
 *
 * Solo entiende declaraciones con su valor y expresiones sueltas, una detrás de otra, como en el cuerpo de
 * una función. La clase `T` y las funciones que se pueden llamar son siempre las mismas y están en
 * `PREAMBULO`: el lector las ve, y es el mismo texto que se compila para comprobar todo esto con GCC y Clang.
 *
 * El trabajo se hace entero de una vez y queda en una lista de sucesos. Verlo paso a paso es recorrerla.
 */
import { analizar } from './analizador.ts';
import type { Analisis } from './analizador.ts';
import type { Binaria, DeclaracionSimple, Expresion, Llamada, Molde, Sentencia } from './arbol.ts';
import { decltypeDe, juzgar, sinDecltypes } from './categorias.ts';
import type { Juicio, Juicios } from './categorias.ts';
import { noSeLee } from './consejos.ts';
import { convertir, decaer } from './conversiones.ts';
import { entender, marcadorDe, valorDeLiteral } from './significado.ts';
import type { Declarado, Significado } from './significado.ts';
import { calificar, cvDe, escribirTipo, fundamental, mismoTipo, sinCv } from './tipos.ts';
import type { Tipo, TipoFuncion } from './tipos.ts';

export const PREAMBULO = `struct T {
  int n;
  T(int n);
  T(const T& otro);
  T(T&& otro);
  T& operator=(const T& otro);
  T& operator=(T&& otro);
  ~T();
};
T crear() { return T(1); }
T nueva() { T x(2); return x; }
T conMove() { T x(3); return std::move(x); }
T vuelta(T x) { return x; }
const T& laMisma(const T& x) { return x; }
int mirar(const T& x) { return x.n; }
int gastar(T&& x) { T dentro = std::move(x); return dentro.n; }
int guardar(T x) { return x.n; }`;

/** Con qué norma se compila y si se deja al compilador ahorrarse las copias que puede ahorrarse. */
export type Modo = 'cpp23' | 'cpp23-sin-elidir' | 'cpp14-sin-elidir';

export const OPCIONES: Readonly<Record<Modo, string>> = {
  cpp23: '-std=c++23',
  'cpp23-sin-elidir': '-std=c++23 -fno-elide-constructors',
  'cpp14-sin-elidir': '-std=c++14 -fno-elide-constructors',
};

export interface Objeto {
  /** En el orden en que nacen, desde 1. */
  readonly numero: number;
  readonly tipo: 'T' | 'int';
  readonly clase: 'variable' | 'temporal' | 'parametro' | 'local';
  /** Vacío si es un temporal. */
  readonly nombre: string;
  readonly constante: boolean;
}

export type Operacion = 'valor' | 'copia' | 'movimiento';

export type Suceso =
  | {
      readonly clase: 'nace';
      readonly objeto: Objeto;
      readonly como: Operacion;
      readonly desde: number | null;
      readonly valor: number;
      readonly linea: number;
    }
  | {
      readonly clase: 'asigna';
      readonly objeto: number;
      readonly como: Operacion;
      readonly desde: number | null;
      readonly valor: number;
      readonly linea: number;
    }
  | {
      readonly clase: 'liga';
      readonly nombre: string;
      readonly objeto: number;
      /** Se liga a un dato de dentro, `.n`, y no al objeto entero. */
      readonly aUnDato: boolean;
      /** El temporal iba a morir al acabar la expresión y ahora vive lo que viva la referencia. */
      readonly alarga: boolean;
      readonly linea: number;
    }
  /** `std::move(x)`: no hace nada, y eso es lo que hay que contar. */
  | { readonly clase: 'permiso'; readonly objeto: number; readonly linea: number }
  | {
      readonly clase: 'muere';
      readonly objeto: number;
      readonly porque: 'expresion' | 'bloque' | 'funcion';
      readonly linea: number;
    }
  /** Se usa un objeto que ya ha muerto. Desde aquí, la norma no dice qué pasa. */
  | { readonly clase: 'indefinido'; readonly objeto: number; readonly linea: number }
  /** Una cuenta da un número que no cabe en un `int`. Tampoco dice la norma qué pasa. */
  | { readonly clase: 'desborda'; readonly linea: number };

export interface FalloDePrograma {
  /** `error` si no compila; `limite` si esta mesa no lo sabe ejecutar. */
  readonly clase: 'error' | 'limite';
  readonly mensaje: string;
  readonly regla: string | null;
  readonly linea: number;
}

export interface Ejecucion {
  readonly sucesos: readonly Suceso[];
  /** Si no compila, no pasa nada. Si la mesa no sabe seguir, los sucesos de antes valen. */
  readonly fallo: FalloDePrograma | null;
  /** Cuánto vale cada nombre de un `int` al llegar al final, y `null` si no se puede leer. */
  readonly numeros: ReadonlyMap<string, number | null>;
}

class Parada extends Error {
  readonly fallo: Omit<FalloDePrograma, 'linea'>;
  constructor(clase: FalloDePrograma['clase'], mensaje: string, regla: string | null = null) {
    super(mensaje);
    this.name = 'Parada';
    this.fallo = { clase, mensaje, regla };
  }
}
class SinDefinir extends Error {}

/** Adónde lleva una expresión que nombra un objeto. */
interface Lugar {
  readonly objeto: number;
  readonly aUnDato: boolean;
  /** Un temporal al que se llega sin pasar por ninguna función: una referencia le alarga la vida. */
  readonly alargable: boolean;
}

interface Vivo {
  readonly objeto: Objeto;
  valor: number;
  vive: boolean;
}

type Hueco = Pick<Objeto, 'clase' | 'nombre' | 'constante'>;
const TEMPORAL: Hueco = { clase: 'temporal', nombre: '', constante: false };

const esT = (tipo: Tipo): boolean => tipo.clase === 'nombrado' && tipo.nombre === 'T';
const esInt = (tipo: Tipo): boolean => tipo.clase === 'fundamental' && tipo.nombre === 'int';
const sinParentesis = (expresion: Expresion): Expresion =>
  expresion.clase === 'parentesis' ? sinParentesis(expresion.dentro) : expresion;

/** `T(int)`: con qué se puede hacer un `T` sin tener otro. */
const DE_UN_ENTERO: TipoFuncion = {
  clase: 'funcion',
  parametros: [{ tipo: fundamental('int'), cvPropio: [], paquete: false }],
  variadica: false,
  cv: [],
  referencia: null,
  noLanza: false,
  noexcept: '',
  retornoFinal: false,
  devuelve: null,
};

class Ejecutor {
  readonly sucesos: Suceso[] = [];
  private readonly analisis: Analisis;
  private significado: Significado;
  private readonly modo: Modo;
  private readonly objetos: Vivo[] = [];
  /** A qué lleva cada nombre: su objeto, o el que tiene detrás si es una referencia. */
  private readonly nombres = new Map<string, Lugar>();
  /** Los temporales de la expresión que se está calculando, en el orden en que han nacido. */
  private temporales: number[] = [];
  /** Lo que muere al cerrar el bloque, de lo primero que nació a lo último. */
  private readonly delBloque: number[] = [];
  private juicios: Juicios['juicios'] = new Map();
  linea = 0;

  constructor(analisis: Analisis, significado: Significado, modo: Modo) {
    this.analisis = analisis;
    this.significado = significado;
    this.modo = modo;
  }

  // ─── Los objetos ────────────────────────────────────────────────────────────────────────────

  private vivo(numero: number): Vivo {
    const suyo = this.objetos[numero - 1];
    if (suyo === undefined) throw new RangeError(`No hay ningún objeto ${numero}.`);
    return suyo;
  }

  private nacer(hueco: Hueco, tipo: Objeto['tipo'], como: Operacion, valor: number, desde: number | null) {
    const objeto: Objeto = { ...hueco, numero: this.objetos.length + 1, tipo };
    this.objetos.push({ objeto, valor, vive: true });
    if (hueco.clase === 'temporal') this.temporales.push(objeto.numero);
    this.sucesos.push({ clase: 'nace', objeto, como, desde, valor, linea: this.linea });
    return objeto.numero;
  }

  private morir(numero: number, porque: 'expresion' | 'bloque' | 'funcion'): void {
    this.vivo(numero).vive = false;
    this.sucesos.push({ clase: 'muere', objeto: numero, porque, linea: this.linea });
  }

  /** Leer o cambiar un objeto muerto no tiene un resultado que contar. */
  private exigirVivo(numero: number): Vivo {
    const suyo = this.vivo(numero);
    if (suyo.vive) return suyo;
    this.sucesos.push({ clase: 'indefinido', objeto: numero, linea: this.linea });
    throw new SinDefinir();
  }

  /** Un `T` nuevo a partir de otro que ya existe: con su copia o con su movimiento. */
  private aPartirDe(hueco: Hueco, desde: number, mueve: boolean): number {
    const origen = this.exigirVivo(desde);
    const numero = this.nacer(hueco, 'T', mueve ? 'movimiento' : 'copia', origen.valor, desde);
    if (mueve) origen.valor = 0;
    return numero;
  }

  // ─── Las expresiones ────────────────────────────────────────────────────────────────────────

  private juicio({ id }: Expresion): Juicio {
    const suyo = this.juicios.get(id);
    if (suyo === undefined) throw new Parada('limite', 'Esta mesa no sabe ejecutar esto.');
    return suyo;
  }

  private fuera(): Parada {
    return new Parada('limite', 'Esta mesa no sabe ejecutar esto. Prueba con las funciones de arriba.');
  }

  /** ¿Lo que nombra se puede vaciar? Un objeto `const` no, aunque sea un xvalue: el constructor pide `T&&`. */
  private seMueve(expresion: Expresion): boolean {
    const { tipo, categoria } = this.juicio(expresion);
    return categoria !== 'lvalue' && !cvDe(tipo).includes('const');
  }

  /** Construye un `T` en un sitio, a partir de lo que valga una expresión ([dcl.init.general] ¶16.6). */
  private construir(expresion: Expresion, hueco: Hueco, directo: boolean): number {
    const { tipo, categoria } = this.juicio(expresion);
    if (!esT(tipo)) {
      const valor = this.numero(expresion);
      if (this.modo !== 'cpp14-sin-elidir' || directo) return this.nacer(hueco, 'T', 'valor', valor, null);
      // Antes de C++17, `T a = 5;` hacía un temporal con el 5 y lo movía a `a`.
      return this.aPartirDe(hueco, this.nacer(TEMPORAL, 'T', 'valor', valor, null), true);
    }
    if (categoria !== 'prvalue')
      return this.aPartirDe(hueco, this.lugar(expresion).objeto, this.seMueve(expresion));
    // Desde C++17 un prvalue no es un objeto: es la receta para hacer el que hay que hacer.
    if (this.modo !== 'cpp14-sin-elidir') return this.receta(expresion, hueco);
    return this.aPartirDe(hueco, this.receta(expresion, TEMPORAL), true);
  }

  /** Sigue un prvalue de tipo `T` hasta el sitio en el que tiene que quedar. */
  private receta(expresion: Expresion, hueco: Hueco): number {
    switch (expresion.clase) {
      case 'parentesis':
        return this.receta(expresion.dentro, hueco);
      case 'construccion': {
        const [unico, otro] = expresion.argumentos;
        if (unico === undefined || otro !== undefined) throw this.fuera();
        return this.construir(unico, hueco, true);
      }
      case 'molde':
        return this.construir(expresion.operando, hueco, true);
      case 'condicional': {
        if (this.modo === 'cpp14-sin-elidir') throw this.fuera();
        return this.construir(this.rama(expresion), hueco, false);
      }
      case 'binaria':
        if (expresion.operador !== ',') throw this.fuera();
        this.tirar(expresion.izquierda);
        return this.receta(expresion.derecha, hueco);
      case 'llamada':
        return this.queDevuelveT(expresion, hueco);
      case 'acceso':
      case 'de-tipo':
      case 'indice':
      case 'literal':
      case 'designada':
      case 'llaves':
      case 'nombre':
      case 'opaca':
      case 'requiere':
      case 'sufija':
      case 'unaria':
        throw this.fuera();
    }
  }

  private rama({ condicion, siEs, siNo }: Extract<Expresion, { clase: 'condicional' }>): Expresion {
    return this.numero(condicion) === 0 ? siNo : siEs;
  }

  private argumento({ argumentos }: Llamada): Expresion {
    const [unico, otro] = argumentos;
    if (unico === undefined || otro !== undefined) throw this.fuera();
    return unico;
  }

  private nombreDe({ funcion }: Llamada): string {
    const suya = sinParentesis(funcion);
    if (suya.clase !== 'nombre') throw this.fuera();
    return suya.nombre.replace(/^::/u, '');
  }

  private queDevuelveT(llamada: Llamada, hueco: Hueco): number {
    const local = (nombre: string): Hueco => ({ clase: 'local', nombre, constante: false });
    switch (this.nombreDe(llamada)) {
      case 'crear': {
        if (this.modo !== 'cpp14-sin-elidir') return this.nacer(hueco, 'T', 'valor', 1, null);
        const dentro = this.nacer(local(''), 'T', 'valor', 1, null);
        const fuera = this.aPartirDe(hueco, dentro, true);
        this.morir(dentro, 'funcion');
        return fuera;
      }
      case 'nueva': {
        if (this.modo === 'cpp23') return this.nacer(hueco, 'T', 'valor', 2, null);
        return this.devolverLocal(this.nacer(local('x'), 'T', 'valor', 2, null), hueco);
      }
      case 'conMove':
        return this.devolverLocal(this.nacer(local('x'), 'T', 'valor', 3, null), hueco);
      case 'vuelta': {
        const parametro = this.parametro(this.argumento(llamada));
        // Un parámetro no se puede elidir, pero al devolverlo se mueve ([class.copy.elision] ¶1.1).
        return this.aPartirDe(hueco, parametro, true);
      }
      default:
        throw this.fuera();
    }
  }

  private devolverLocal(dentro: number, hueco: Hueco): number {
    const fuera = this.aPartirDe(hueco, dentro, true);
    this.morir(dentro, 'funcion');
    return fuera;
  }

  /**
   * La norma deja elegir si un parámetro muere al volver la función o al acabar la expresión entera
   * ([expr.call] ¶6). GCC y Clang hacen lo segundo en Linux: muere con los temporales, en su turno.
   */
  private parametro(expresion: Expresion): number {
    const hueco: Hueco = { clase: 'parametro', nombre: 'x', constante: false };
    const numero = this.construir(expresion, hueco, false);
    this.temporales.push(numero);
    return numero;
  }

  /** El objeto del que habla una expresión. Si todavía no hay ninguno, lo crea: es un temporal. */
  private lugar(expresion: Expresion): Lugar {
    const { tipo, categoria } = this.juicio(expresion);
    if (categoria === 'prvalue') {
      const objeto = esT(tipo)
        ? this.receta(expresion, TEMPORAL)
        : this.nacer(TEMPORAL, 'int', 'valor', this.numero(expresion), null);
      return { objeto, aUnDato: false, alargable: true };
    }
    switch (expresion.clase) {
      case 'parentesis':
        return this.lugar(expresion.dentro);
      case 'nombre': {
        const suyo = this.nombres.get(expresion.nombre);
        if (suyo === undefined) throw this.fuera();
        return suyo;
      }
      case 'acceso': {
        if (expresion.operador !== '.' || expresion.miembro !== 'n') throw this.fuera();
        return { ...this.lugar(expresion.objeto), aUnDato: true };
      }
      case 'condicional': {
        // Antes de C++17, si una de las dos era un prvalue, el resultado era otro objeto y no esta misma rama.
        const conPrvalue = [expresion.siEs, expresion.siNo].some(
          (una) => this.juicio(una).categoria === 'prvalue',
        );
        if (this.modo === 'cpp14-sin-elidir' && conPrvalue) throw this.fuera();
        return this.lugar(this.rama(expresion));
      }
      case 'molde':
        return this.moldeALugar(expresion);
      case 'binaria':
        return this.binariaALugar(expresion);
      case 'unaria':
        if (expresion.operador !== '++' && expresion.operador !== '--') throw this.fuera();
        return this.sumar(expresion.operando, expresion.operador === '++' ? 1 : -1);
      case 'llamada':
        return this.llamadaALugar(expresion);
      case 'construccion':
      case 'de-tipo':
      case 'indice':
      case 'literal':
      case 'designada':
      case 'llaves':
      case 'opaca':
      case 'requiere':
      case 'sufija':
        throw this.fuera();
    }
  }

  private moldeALugar(molde: Molde): Lugar {
    return this.comoReferenciaA(this.juicio(molde).tipo, molde.operando);
  }

  /** Aquello a lo que se liga una referencia. De un número, si lo que se pide es un `T`, nace un temporal. */
  private comoReferenciaA(tipo: Tipo, expresion: Expresion): Lugar {
    const suyo = this.juicio(expresion).tipo;
    if (esT(tipo) && !esT(suyo))
      return { objeto: this.construir(expresion, TEMPORAL, true), aUnDato: false, alargable: true };
    if (!esT(suyo) && !(esInt(suyo) && esInt(tipo))) throw this.fuera();
    return this.lugar(expresion);
  }

  private llamadaALugar(llamada: Llamada): Lugar {
    const nombre = this.nombreDe(llamada);
    if (nombre === 'std::as_const' && this.modo === 'cpp14-sin-elidir')
      throw new Parada('error', '`std::as_const` llegó con C++17, y aquí se compila con C++14.');
    const dentro = this.comoReferenciaA(this.juicio(llamada).tipo, this.argumento(llamada));
    // Una función devuelve una referencia, y desde fuera ya no se ve que detrás hay un temporal.
    const lugar = { ...dentro, alargable: false };
    if (nombre === 'laMisma' || nombre === 'std::as_const') return lugar;
    if (nombre !== 'std::move' && !nombre.startsWith('std::forward<')) throw this.fuera();
    this.sucesos.push({ clase: 'permiso', objeto: dentro.objeto, linea: this.linea });
    return lugar;
  }

  private binariaALugar(expresion: Binaria): Lugar {
    const { operador, izquierda, derecha } = expresion;
    if (operador === ',') {
      this.tirar(izquierda);
      return this.lugar(derecha);
    }
    if (operador === '=' && esT(this.juicio(izquierda).tipo)) return this.asignarT(izquierda, derecha);
    if (!['=', '+=', '-=', '*='].includes(operador)) throw this.fuera();
    // Desde C++17, la derecha se calcula antes que la izquierda ([expr.ass] ¶1).
    const valor = this.numero(derecha);
    const lugar = this.lugar(izquierda);
    const antes = this.exigirVivo(lugar.objeto).valor;
    return this.escribir(
      lugar,
      operador === '=' ? valor : this.cabe(operar(operador.slice(0, -1), antes, valor)),
    );
  }

  private asignarT(izquierda: Expresion, derecha: Expresion): Lugar {
    // De un número, primero hace falta un `T`: un temporal que nace de su constructor.
    const deNumero = !esT(this.juicio(derecha).tipo);
    const mueve = deNumero || this.seMueve(derecha);
    const desde = deNumero ? this.construir(derecha, TEMPORAL, true) : this.lugar(derecha).objeto;
    const lugar = this.lugar(izquierda);
    const origen = this.exigirVivo(desde);
    const destino = this.exigirVivo(lugar.objeto);
    const { valor } = origen;
    if (mueve) origen.valor = 0;
    destino.valor = valor;
    const como = mueve ? 'movimiento' : 'copia';
    this.sucesos.push({ clase: 'asigna', objeto: lugar.objeto, como, desde, valor, linea: this.linea });
    return { ...lugar, alargable: false };
  }

  private sumar(operando: Expresion, cuanto: number): Lugar {
    const lugar = this.lugar(operando);
    return this.escribir(lugar, this.cabe(this.exigirVivo(lugar.objeto).valor + cuanto));
  }

  /** Una cuenta entre `int` tiene que caber en un `int`. Si no, el programa ya no tiene un resultado ([expr.pre] ¶4). */
  private cabe(valor: number): number {
    if (valor >= -(2 ** 31) && valor < 2 ** 31) return valor;
    this.sucesos.push({ clase: 'desborda', linea: this.linea });
    throw new SinDefinir();
  }

  private escribir(lugar: Lugar, valor: number): Lugar {
    this.exigirVivo(lugar.objeto).valor = valor;
    const { objeto } = lugar;
    this.sucesos.push({ clase: 'asigna', objeto, como: 'valor', desde: null, valor, linea: this.linea });
    return lugar;
  }

  /** Lo que vale una expresión de tipo `int` o `bool`. */
  private numero(expresion: Expresion): number {
    const { tipo, categoria } = this.juicio(expresion);
    if (tipo.clase !== 'fundamental' || !['int', 'bool'].includes(tipo.nombre)) throw this.fuera();
    if (categoria !== 'prvalue') return this.exigirVivo(this.lugar(expresion).objeto).valor;
    switch (expresion.clase) {
      case 'parentesis':
        return this.numero(expresion.dentro);
      case 'literal':
        if (expresion.forma === 'booleano') return expresion.texto === 'true' ? 1 : 0;
        return valorDeLiteral(expresion.texto, expresion.forma) ?? NaN;
      case 'unaria': {
        const valor = this.numero(expresion.operando);
        if (expresion.operador === '!') return valor === 0 ? 1 : 0;
        if (expresion.operador === '-') return this.cabe(-valor);
        if (expresion.operador === '+') return valor;
        throw this.fuera();
      }
      case 'sufija': {
        const lugar = this.lugar(expresion.operando);
        const antes = this.exigirVivo(lugar.objeto).valor;
        this.escribir(lugar, this.cabe(antes + (expresion.operador === '++' ? 1 : -1)));
        return antes;
      }
      case 'binaria':
        return this.binariaANumero(expresion);
      case 'condicional':
        return this.numero(this.rama(expresion));
      case 'llamada':
        return this.queDevuelveInt(expresion);
      case 'acceso':
      case 'construccion':
      case 'de-tipo':
      case 'indice':
      case 'designada':
      case 'llaves':
      case 'molde':
      case 'nombre':
      case 'opaca':
      case 'requiere':
        throw this.fuera();
    }
  }

  private binariaANumero({ operador, izquierda, derecha }: Binaria): number {
    if (operador === ',') {
      this.tirar(izquierda);
      return this.numero(derecha);
    }
    const antes = this.sucesos.length;
    const a = this.numero(izquierda);
    if (operador === '&&') return a === 0 ? 0 : Math.min(1, Math.abs(this.numero(derecha)));
    if (operador === '||') return a === 0 ? Math.min(1, Math.abs(this.numero(derecha))) : 1;
    const mitad = this.sucesos.length;
    const b = this.numero(derecha);
    this.exigirOrden(antes, mitad, izquierda, derecha);
    return this.cabe(operar(operador, a, b));
  }

  /**
   * La norma no dice qué lado de `+` se calcula antes ([intro.execution] ¶10). Da igual si solo uno de los
   * dos hace algo y el otro es un número; si no, el resultado depende del compilador y aquí no se cuenta.
   */
  private exigirOrden(antes: number, mitad: number, izquierda: Expresion, derecha: Expresion): void {
    const haceAlgo = [mitad > antes, this.sucesos.length > mitad];
    const [uno, otro] = [izquierda, derecha].map((lado) => sinParentesis(lado).clase === 'literal');
    if ((haceAlgo[0] === true && otro !== true) || (haceAlgo[1] === true && uno !== true))
      throw new Parada(
        'limite',
        'La norma no dice qué lado se calcula antes, y aquí importa. Sepáralo en dos líneas.',
        '[intro.execution] ¶10',
      );
  }

  private queDevuelveInt(llamada: Llamada): number {
    const argumento = this.argumento(llamada);
    switch (this.nombreDe(llamada)) {
      case 'mirar':
        return this.exigirVivo(this.lugarODeNumero(argumento)).valor;
      case 'gastar': {
        const desde = this.lugarODeNumero(argumento);
        const dentro = this.aPartirDe({ clase: 'local', nombre: 'dentro', constante: false }, desde, true);
        const { valor } = this.vivo(dentro);
        this.morir(dentro, 'funcion');
        return valor;
      }
      case 'guardar': {
        const parametro = this.parametro(argumento);
        return this.vivo(parametro).valor;
      }
      default:
        throw this.fuera();
    }
  }

  /** El objeto al que se liga un parámetro que es una referencia a `T`. De un número nace un temporal. */
  private lugarODeNumero(expresion: Expresion): number {
    return esT(this.juicio(expresion).tipo)
      ? this.lugar(expresion).objeto
      : this.construir(expresion, TEMPORAL, true);
  }

  /** Calcula algo por lo que hace. Un prvalue de clase se convierte en un temporal ([class.temporary] ¶2). */
  private tirar(expresion: Expresion): void {
    const { tipo, categoria } = this.juicio(expresion);
    if (esT(tipo) || categoria !== 'prvalue') this.lugar(expresion);
    else if (esInt(tipo) || mismoTipo(sinCv(tipo), fundamental('bool'))) this.numero(expresion);
    else throw this.fuera();
  }

  // ─── Las sentencias ─────────────────────────────────────────────────────────────────────────

  /** Mira que todo compile, sin ejecutar nada: un programa con un error no llega a existir. */
  comprobar(sentencias: readonly Sentencia[], lineaDe: (desde: number) => number): void {
    const vistos = new Set<string>();
    for (const sentencia of sentencias) {
      this.linea = lineaDe(sentencia.desde);
      if (sentencia.clase === 'expresion') this.juzgarEntera(sentencia.expresion);
      if (sentencia.clase !== 'declaracion') continue;
      for (const { declarado, valor } of this.variablesDe(sentencia)) {
        const { nombre } = declarado;
        if (vistos.has(nombre))
          throw new Parada('error', `\`${nombre}\` ya está declarado.`, '[basic.scope.scope] ¶5');
        vistos.add(nombre);
        this.exigirConversion(declarado, valor);
      }
    }
  }

  private juzgarEntera(expresion: Expresion): Juicio {
    const { juicios, fallo } = juzgar(expresion, this.analisis, this.significado);
    if (fallo !== null) throw new Parada(fallo.clase, fallo.mensaje, fallo.regla);
    this.juicios = juicios;
    return this.juicio(expresion);
  }

  expresion(expresion: Expresion): void {
    this.juzgarEntera(expresion);
    this.tirar(expresion);
    this.acabarExpresion([]);
  }

  /** Mueren los temporales, del último al primero, salvo los que una referencia se haya quedado. */
  private acabarExpresion(quedan: readonly number[]): void {
    for (const numero of this.temporales.toReversed()) {
      if (!quedan.includes(numero) && this.vivo(numero).vive) this.morir(numero, 'expresion');
    }
    this.temporales = [];
  }

  /** Lo que declara una línea, con la expresión de la que nace cada cosa. */
  private variablesDe(sentencia: DeclaracionSimple): readonly {
    readonly declarado: Declarado;
    readonly valor: Expresion;
    readonly directo: boolean;
  }[] {
    const declarados = this.significado.declarados.filter((uno) => uno.sentencia === sentencia.id);
    if (declarados.length === 0) throw this.fuera();
    return declarados.map((declarado) => {
      const completo = sentencia.declaradores.find(({ id }) => id === declarado.nodo);
      const { inicializador } = completo ?? {};
      const dura = declarado.sueltas.find((palabra) =>
        ['static', 'thread_local', 'extern'].includes(palabra),
      );
      if (dura !== undefined)
        throw new Parada(
          'limite',
          `Con \`${dura}\`, \`${declarado.nombre}\` no muere al cerrar la llave, y esta mesa solo cuenta lo que vive en el bloque.`,
        );
      if (declarado.que === 'funcion')
        throw new Parada(
          'limite',
          `Esto no crea ningún objeto: declara una función llamada \`${declarado.nombre}\`.`,
        );
      const [valor, otro] = inicializador?.valores ?? [];
      if (
        inicializador === null ||
        inicializador === undefined ||
        valor === undefined ||
        otro !== undefined
      ) {
        throw new Parada(
          'limite',
          `Dale un valor a \`${declarado.nombre}\`, como en \`T ${declarado.nombre} = crear();\`.`,
        );
      }
      const { tipo } = declarado.lectura;
      if (valor.clase === 'llaves' && inicializador.forma === 'igual' && tipo !== null && esAuto(tipo))
        throw new Parada(
          'limite',
          'Con `=` y llaves, `auto` deduce una lista, una `std::initializer_list`, aunque dentro haya una sola cosa. Eso lo cuenta la mesa de la deducción.',
        );
      const [unico, segundo] = valor.clase === 'llaves' ? valor.elementos : [];
      return {
        declarado,
        valor: unico === undefined || segundo !== undefined ? valor : unico,
        // Con llaves, `T a = {5};` elige un constructor y no pasa por ningún temporal ([dcl.init.list] ¶3).
        directo: inicializador.forma !== 'igual' || valor.clase === 'llaves',
      };
    });
  }

  declaracion(sentencia: DeclaracionSimple): void {
    for (const { declarado, valor, directo } of this.variablesDe(sentencia)) {
      const { tipo, operando } = this.exigirConversion(declarado, valor);
      const { nombre } = declarado;
      if (tipo.clase === 'referencia') this.referencia(nombre, tipo.a, valor, operando);
      else this.objeto(nombre, tipo, valor, directo);
    }
  }

  /** El tipo que se ha deducido de una variable, para cuando la nombren las líneas de después. */
  private apuntar(cual: Declarado, tipo: Tipo): void {
    const declarados = this.significado.declarados.map((uno) =>
      uno === cual ? { ...uno, lectura: { ...uno.lectura, tipo } } : uno,
    );
    this.significado = { ...this.significado, declarados };
  }

  private exigirConversion(
    declarado: Declarado,
    valor: Expresion,
  ): { readonly tipo: Tipo; readonly operando: Juicio } {
    const { nombre, lectura } = declarado;
    if (lectura.tipo === null) throw this.fuera();
    const escrito = sinDecltypes(lectura.tipo, valor, this.analisis, this.significado);
    if (escrito === null)
      throw new Parada(
        'limite',
        `El tipo de \`${nombre}\` sale de un \`decltype\` que esta mesa no sabe calcular.`,
      );
    const operando = this.juzgarEntera(valor);
    const tipo = deducir(escrito, operando);
    if (tipo === null)
      throw new Parada(
        'limite',
        `El tipo de \`${nombre}\` lo deduce el compilador, y de esa forma lo cuenta la mesa de la deducción.`,
      );
    if (tipo !== lectura.tipo) this.apuntar(declarado, tipo);
    const conversion = convertir(operando, tipo, (clase) => (clase === 'T' ? [DE_UN_ENTERO] : []));
    if (conversion === null) {
      throw new Parada(
        'error',
        `\`${nombre}\` es de tipo \`${escribirTipo(tipo)}\`, y eso no admite un ${operando.categoria} de tipo \`${escribirTipo(operando.tipo)}\`.`,
        tipo.clase === 'referencia' ? '[dcl.init.ref] ¶5' : '[dcl.init.general] ¶16',
      );
    }
    return { tipo, operando };
  }

  private objeto(nombre: string, tipo: Tipo, valor: Expresion, directo: boolean): void {
    const hueco: Hueco = { clase: 'variable', nombre, constante: cvDe(tipo).includes('const') };
    const numero = esT(tipo)
      ? this.construir(valor, hueco, directo)
      : esInt(tipo)
        ? this.nacer(hueco, 'int', 'valor', this.numero(valor), null)
        : null;
    if (numero === null) throw this.fuera();
    this.nombres.set(nombre, { objeto: numero, aUnDato: false, alargable: false });
    this.acabarExpresion([]);
    this.delBloque.push(numero);
  }

  private referencia(nombre: string, a: Tipo, valor: Expresion, operando: Juicio): void {
    if (!esT(a) && !esInt(a)) throw this.fuera();
    // Ligar un `const T&` a un número crea un `T` con él, y la referencia se queda con ese.
    const lugar: Lugar =
      esT(a) && !esT(operando.tipo)
        ? { objeto: this.construir(valor, TEMPORAL, true), aUnDato: false, alargable: true }
        : this.lugar(valor);
    const { objeto, aUnDato } = lugar;
    const alarga = lugar.alargable && this.temporales.includes(objeto);
    this.nombres.set(nombre, { objeto, aUnDato, alargable: false });
    this.sucesos.push({ clase: 'liga', nombre, objeto, aUnDato, alarga, linea: this.linea });
    this.acabarExpresion(alarga ? [objeto] : []);
    if (alarga) this.delBloque.push(objeto);
  }

  cerrarBloque(): ReadonlyMap<string, number | null> {
    const numeros = new Map<string, number | null>();
    for (const [nombre, { objeto, aUnDato }] of this.nombres) {
      const suyo = this.vivo(objeto);
      if (suyo.objeto.tipo === 'int' || aUnDato) numeros.set(nombre, suyo.vive ? suyo.valor : null);
    }
    for (const numero of this.delBloque.toReversed()) this.morir(numero, 'bloque');
    return numeros;
  }
}

const esAuto = (tipo: Tipo): boolean => marcadorDe(tipo) === 'auto';

/**
 * El tipo de una variable declarada con `auto`, `auto&`, `auto&&` o `decltype(auto)`, y sus versiones con
 * `const`. `auto` a secas tira la referencia y el `const` de lo que le dan ([dcl.type.auto.deduct] ¶3). De
 * las demás formas da `null`: tienen su propia mesa.
 */
function deducir(escrito: Tipo, juicio: Juicio): Tipo | null {
  const marcador = marcadorDe(escrito);
  if (marcador === null) return escrito;
  if (marcador === 'decltype(auto)') return decltypeDe(juicio).sinParentesis;
  if (escrito.clase === 'marcador') return calificar(sinCv(decaer(juicio.tipo)), escrito.cv);
  if (escrito.clase !== 'referencia' || escrito.a.clase !== 'marcador') return null;
  // `auto&&` se liga a todo: a un lvalue, como un `&`.
  const reenvia = escrito.valor === 'rvalue' && escrito.a.cv.length === 0;
  const valor = reenvia && juicio.categoria === 'lvalue' ? 'lvalue' : escrito.valor;
  return { clase: 'referencia', valor, a: calificar(juicio.tipo, escrito.a.cv) };
}

function operar(operador: string, a: number, b: number): number {
  switch (operador) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '<':
      return Number(a < b);
    case '>':
      return Number(a > b);
    case '==':
      return Number(a === b);
    case '!=':
      return Number(a !== b);
    default:
      throw new Parada('limite', `\`${operador}\` no se calcula en esta mesa.`);
  }
}

/** Ejecuta las líneas del lector como el cuerpo de una función, detrás de `PREAMBULO`. */
export function ejecutar(lineas: string, modo: Modo): Ejecucion {
  const analisis = analizar(`${PREAMBULO}\n${lineas}`, 'cpp');
  const significado = entender(analisis);
  const ejecutor = new Ejecutor(analisis, significado, modo);
  const propias = analisis.sentencias.filter(({ desde }) => desde > PREAMBULO.length);
  const antes = PREAMBULO.split('\n').length;
  const lineaDe = (desde: number): number => analisis.texto.slice(0, desde).split('\n').length - antes;
  const [error] = significado.errores;
  const sinNumeros: Ejecucion['numeros'] = new Map();
  if (error !== undefined) {
    const { mensaje, regla, desde } = error;
    return {
      sucesos: [],
      fallo: { clase: noSeLee(error) ? 'limite' : 'error', mensaje, regla, linea: lineaDe(desde) },
      numeros: sinNumeros,
    };
  }
  try {
    ejecutor.comprobar(propias, lineaDe);
    for (const sentencia of propias) {
      ejecutor.linea = lineaDe(sentencia.desde);
      if (sentencia.clase === 'declaracion') ejecutor.declaracion(sentencia);
      else if (sentencia.clase === 'expresion') ejecutor.expresion(sentencia.expresion);
      else throw new Parada('limite', 'Aquí solo se declaran objetos y se calculan expresiones.');
    }
    return { sucesos: ejecutor.sucesos, numeros: ejecutor.cerrarBloque(), fallo: null };
  } catch (parada) {
    if (parada instanceof SinDefinir) return { sucesos: ejecutor.sucesos, fallo: null, numeros: sinNumeros };
    if (!(parada instanceof Parada)) throw parada;
    // Lo que no compila no se ejecuta, así que no ha pasado nada.
    return {
      sucesos: ejecutor.sucesos,
      fallo: { ...parada.fallo, linea: ejecutor.linea },
      numeros: sinNumeros,
    };
  }
}
