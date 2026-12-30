/**
 * Del árbol al significado: qué declara cada nombre y de qué tipo es, o por qué no puede existir.
 *
 * Un declarador se escribe de fuera hacia dentro y se entiende al revés, del nombre hacia fuera
 * (N4950 [dcl.meaning.general] ¶5 a ¶8). Aquí salen las capas en ese orden, que es también el de la frase
 * en español, y con ellas se construye el tipo empezando por la base.
 *
 * Los errores de este archivo son los de significado: la gramática acepta `int &a[3];`, y la norma dice
 * que ese tipo no existe. Cada uno señala su sitio y el párrafo que lo prohíbe.
 */
import type { Analisis } from './analizador.ts';
import { esPaquete, nombreDe } from './analizador.ts';
import type {
  ClaveDeClase,
  Declarador,
  DeclaradorArray,
  DeclaradorCompleto,
  DeclaradorFuncion,
  Enumerador,
  Especificador,
  Expresion,
  IdDeTipo,
  IdNodo,
  Nodo,
  NodoBase,
  Parametro,
  ParametroDePlantilla,
  Sentencia,
  ValorDeReferencia,
} from './arbol.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';
import { hijosDe } from './arbol.ts';
import { nombreDeLaBiblioteca, SINONIMOS_DE_LA_BIBLIOTECA } from './biblioteca.ts';
import { contarElementos } from './inicializar.ts';
import type { Datos } from './inicializar.ts';
import type { ErrorDeAnalisis, Lenguaje } from './lexico.ts';
import {
  ajustarParametro,
  arrayDe,
  bytesDe,
  calificar,
  cvDe,
  esDeMiembro,
  escribirTipo,
  esVoid,
  fundamental,
  funcionQue,
  identidadDe,
  miembroDe,
  punteroA,
  referenciaA,
  seDecideAlEjecutar,
  sinCv,
  SIN_CV,
  unirCv,
} from './tipos.ts';
import type { Construido, Cv, Limite, Nombrado, ParametroDeTipo, Tipo } from './tipos.ts';
import { huecosDe } from './huecos.ts';

export interface ErrorDeSignificado extends ErrorDeAnalisis {
  /** Párrafo de la norma que lo prohíbe, o `null` si es un error de escritura. */
  readonly regla: string | null;
}

interface CapaBase {
  readonly nodo: IdNodo;
}

export interface CapaPuntero extends CapaBase {
  readonly clase: 'puntero';
  readonly cv: Cv;
}

export interface CapaReferencia extends CapaBase {
  readonly clase: 'referencia';
  readonly valor: ValorDeReferencia;
}

export interface CapaMiembro extends CapaBase {
  readonly clase: 'miembro';
  readonly de: string;
  readonly cv: Cv;
}

export interface CapaArray extends CapaBase {
  readonly clase: 'array';
  readonly limite: Limite;
  /** Los calificadores que en C van dentro del corchete de un parámetro: `int a[const 5]`. */
  readonly cv: Cv;
  /** Con un tamaño que C decide al ejecutar, la variable `const` que en C++ sí habría valido. */
  readonly noBasta: string | null;
}

export interface CapaFuncion extends CapaBase {
  readonly clase: 'funcion';
  readonly parametros: readonly ParametroLeido[];
  readonly variadica: boolean;
  readonly cv: Cv;
  readonly referencia: ValorDeReferencia | null;
  readonly noLanza: boolean | null;
  readonly noexcept: string;
  /** Con retorno final, lo que devuelve no está a la izquierda: es otro tipo entero, detrás de `->`. */
  readonly retornoFinal: Lectura | null;
}

/** Una pieza del declarador que añade algo al tipo. */
export type Capa = CapaPuntero | CapaReferencia | CapaMiembro | CapaArray | CapaFuncion;

/** Los especificadores de la izquierda, reducidos a un tipo. */
export interface Base {
  /** `null` si las palabras no forman un tipo. */
  readonly tipo: Tipo | null;
  /** Cómo se cita: con el alias sin deshacer y los calificadores delante, «const Manejador». */
  readonly escrito: string;
  /** Lo que nombra el alias, si la base es uno. */
  readonly alias: Tipo | null;
  readonly nodos: readonly IdNodo[];
}

/** Lo que dice un declarador, leído del nombre hacia fuera. */
export interface Lectura {
  readonly capas: readonly Capa[];
  readonly base: Base;
  readonly tipo: Tipo | null;
  /** El nodo que termina la lectura: el declarador completo, el parámetro o el tipo sin nombre. */
  readonly nodo: IdNodo;
}

export interface ParametroLeido {
  readonly nodo: IdNodo;
  readonly nombre: string | null;
  readonly paquete: boolean;
  /** Es el parámetro explícito de objeto: `this S& self`. */
  readonly esObjeto: boolean;
  readonly lectura: Lectura;
}

export type ClaseDeDeclarado =
  'variable' | 'funcion' | 'alias' | 'miembro' | 'metodo' | 'constructor' | 'destructor';

/** Un nombre que la declaración presenta, con su tipo. */
export interface Declarado {
  readonly nombre: string;
  readonly que: ClaseDeDeclarado;
  readonly lectura: Lectura;
  /** El nodo de su declarador completo, o el de la sentencia si es un alias. */
  readonly nodo: IdNodo;
  readonly sentencia: IdNodo;
  /** Depende de los parámetros de una plantilla. */
  readonly enPlantilla: boolean;
  /** La clase en la que se declara, con sus dos puntos: `S::`. Vacío si está fuera de todas. */
  readonly ruta: string;
  /** Palabras que hablan del nombre y no del tipo: `static`, `inline`, `constexpr`… */
  readonly sueltas: readonly string[];
  /** Los bits que ocupa, si es un campo de bits; como se escribieron, si no se pueden calcular. */
  readonly bits: number | string | null;
}

/** Por qué no se puede escribir en un objeto entero de una clase aunque no sea `const`. */
export interface Candado {
  /** El miembro que lo impide, con su camino: `dentro.k`. Vacío si es la clase entera. */
  readonly miembro: string;
  readonly causa: 'const' | 'referencia' | 'operador';
  /** Un miembro en el que sí se puede escribir, si la clase tiene alguno. */
  readonly libre: string | null;
}

/** Una guía de deducción: qué recibe y, como lo que devuelve, qué tipo se obtiene. */
export interface GuiaLeida {
  readonly plantilla: string;
  readonly lectura: Lectura;
  readonly sentencia: IdNodo;
  readonly explicita: boolean;
}

export interface Significado {
  readonly declarados: readonly Declarado[];
  /** Los tipos escritos dentro de una expresión, por su nodo: el de `static_cast<int&&>(x)`. */
  readonly tipos: ReadonlyMap<IdNodo, Tipo | null>;
  /** El tipo de cada valor de un `enum`, por los nombres con los que se puede escribir. */
  readonly enumeradores: ReadonlyMap<string, Tipo>;
  /** Las guías de deducción, en el orden en que se escriben. */
  readonly guias: readonly GuiaLeida[];
  readonly errores: readonly ErrorDeSignificado[];
  /** Las clases que al final del texto están definidas. */
  readonly completas: ReadonlySet<string>;
  readonly candados: ReadonlyMap<string, Candado>;
  /** Los datos de cada clase, y si se rellenan uno a uno. */
  readonly datos: ReadonlyMap<string, Datos>;
}

type Conocido =
  | { readonly clase: 'alias'; readonly tipo: Tipo | null }
  | { readonly clase: 'clase'; readonly tipo: Nombrado }
  | { readonly clase: 'parametro'; readonly tipo: Tipo }
  | {
      readonly clase: 'valor';
      readonly tipo: Tipo | null;
      readonly valor: number | null;
      /** Vale siempre lo mismo y se sabe al compilar. En C, una variable `const` no basta (§6.6 ¶7). */
      readonly constante: boolean;
    }
  /** Un parámetro de plantilla que es un valor: `int N`. No se sabe cuánto vale. */
  | { readonly clase: 'abierto' };

interface Contexto {
  /** La clase cuyos miembros se están leyendo. */
  readonly enClase: string | null;
  /** Lo que lleva delante, visto desde fuera, un tipo que se defina aquí: `S::`. */
  readonly ruta: string;
  readonly enPlantilla: boolean;
  /** La sentencia no declara más que una clase: `struct S;`. */
  readonly anuncia: boolean;
  /** Dentro de la lista de parámetros de una función, donde C admite `[*]`. */
  readonly enParametros: boolean;
}

const FUERA: Contexto = { enClase: null, ruta: '', enPlantilla: false, anuncia: false, enParametros: false };

/** Combinaciones de palabras que forman un tipo fundamental, con el nombre que les da Clang. */
const COMBINACIONES: Readonly<Record<string, string>> = {
  void: 'void',
  bool: 'bool',
  _Bool: 'bool',
  char: 'char',
  'char signed': 'signed char',
  'char unsigned': 'unsigned char',
  char8_t: 'char8_t',
  char16_t: 'char16_t',
  char32_t: 'char32_t',
  wchar_t: 'wchar_t',
  short: 'short',
  'int short': 'short',
  'short signed': 'short',
  'int short signed': 'short',
  'short unsigned': 'unsigned short',
  'int short unsigned': 'unsigned short',
  int: 'int',
  signed: 'int',
  'int signed': 'int',
  unsigned: 'unsigned int',
  'int unsigned': 'unsigned int',
  long: 'long',
  'int long': 'long',
  'long signed': 'long',
  'int long signed': 'long',
  'long unsigned': 'unsigned long',
  'int long unsigned': 'unsigned long',
  'long long': 'long long',
  'int long long': 'long long',
  'long long signed': 'long long',
  'int long long signed': 'long long',
  'long long unsigned': 'unsigned long long',
  'int long long unsigned': 'unsigned long long',
  float: 'float',
  double: 'double',
  'double long': 'long double',
  '_Complex float': '_Complex float',
  '_Complex double': '_Complex double',
  '_Complex double long': '_Complex long double',
};

const ALMACENAMIENTO_QUE_ANUNCIA = 'extern';

const REFERENCIA_A_REFERENCIA: Construido = {
  ok: false,
  prohibicion: {
    mensaje:
      'No hay referencias a referencias. Solo pueden juntarse dos si una viene de un alias o de una plantilla, y entonces quedan en una.',
    regla: '[dcl.ref] ¶5',
  },
};

class Lector {
  readonly declarados: Declarado[] = [];
  readonly tipos = new Map<IdNodo, Tipo | null>();
  readonly enumeradores = new Map<string, Tipo>();
  readonly guias: GuiaLeida[] = [];
  readonly errores: ErrorDeSignificado[] = [];
  private readonly analisis: Analisis;
  private readonly lenguaje: Lenguaje;
  private readonly ambitos: Map<string, Conocido>[] = [new Map<string, Conocido>()];
  readonly completas = new Set<string>();
  readonly candados = new Map<string, Candado>();
  readonly datos = new Map<string, Datos>();
  /** Las estructuras de C que acaban en un array sin tamaño. */
  private readonly conCola = new Set<string>();
  /** Las clases que se están definiendo ahora mismo, de fuera hacia dentro. */
  private readonly abiertas: string[] = [];
  /** Clases sin constructor propio y con algún dato sin valor: un objeto `const` suyo hay que inicializarlo. */
  private readonly sinValorInicial = new Set<string>();

  constructor(analisis: Analisis) {
    this.analisis = analisis;
    this.lenguaje = analisis.lenguaje;
  }

  // ─── Errores ────────────────────────────────────────────────────────────────────────────────

  private error(mensaje: string, regla: string | null, sitio: { desde: number; hasta: number }): void {
    this.errores.push({ mensaje, regla, desde: sitio.desde, hasta: sitio.hasta });
  }

  /** El trozo de texto que es del nodo y no de sus hijos: en `int &a[3]`, los corchetes. */
  private sitioDe(nodo: NodoBase): { desde: number; hasta: number } {
    const propios = nodo.simbolos.flatMap((indice) => {
      const simbolo = this.analisis.simbolos[indice];
      return simbolo === undefined ? [] : [simbolo];
    });
    const primero = propios[0];
    const ultimo = propios.at(-1);
    if (primero === undefined || ultimo === undefined) return nodo;
    return { desde: primero.desde, hasta: ultimo.hasta };
  }

  // ─── Nombres ────────────────────────────────────────────────────────────────────────────────

  private buscar(nombre: string): Conocido | null {
    for (let nivel = this.ambitos.length - 1; nivel >= 0; nivel -= 1) {
      const conocido = this.ambitos[nivel]?.get(nombre);
      if (conocido !== undefined) return conocido;
    }
    return null;
  }

  private declarar(nombre: string, conocido: Conocido, contexto: Contexto): void {
    if (nombre === contexto.enClase) return;
    this.ambitos.at(-1)?.set(nombre, conocido);
    if (contexto.enClase !== null && this.lenguaje === 'cpp')
      this.ambitos.at(-2)?.set(`${contexto.enClase}::${nombre}`, conocido);
  }

  // ─── Sentencias ─────────────────────────────────────────────────────────────────────────────

  sentencia(sentencia: Sentencia, contexto: Contexto): void {
    switch (sentencia.clase) {
      case 'declaracion': {
        const anuncia = sentencia.declaradores.length === 0;
        const base = this.base(sentencia.especificadores, { ...contexto, anuncia });
        for (const completo of sentencia.declaradores) {
          this.declaradorCompleto(completo, base, sentencia.especificadores, sentencia.id, contexto);
        }
        return;
      }
      case 'alias': {
        const lectura = this.idDeTipo(sentencia.tipo, contexto);
        const { nombre } = sentencia.nombre;
        this.declarar(nombre, { clase: 'alias', tipo: lectura.tipo }, contexto);
        this.anotar(nombre, 'alias', lectura, sentencia.id, sentencia.id, contexto, []);
        return;
      }
      case 'plantilla': {
        this.ambitos.push(new Map<string, Conocido>());
        const deClase = declaraClase(sentencia.declaracion);
        for (const parametro of sentencia.parametros) this.parametroDePlantilla(parametro, deClase, contexto);
        this.sentencia(sentencia.declaracion, { ...contexto, enPlantilla: true });
        this.ambitos.pop();
        return;
      }
      case 'expresion':
        this.tiposDentroDe(sentencia, contexto);
        return;
      case 'guia': {
        const base: Base = {
          tipo: { clase: 'marcador', forma: 'auto', concepto: null, cv: SIN_CV },
          escrito: 'auto',
          alias: null,
          nodos: [],
        };
        const lectura = this.lectura(sentencia.declarador, base, sentencia.id, contexto);
        const { plantilla, id, explicita } = sentencia;
        this.guias.push({ plantilla, lectura, sentencia: id, explicita });
        return;
      }
      case 'concepto':
      case 'etiqueta':
        return;
    }
  }

  /** Lee los tipos que hay escritos dentro de una expresión, donde se ven los nombres de este punto. */
  private tiposDentroDe(nodo: Nodo, contexto: Contexto): void {
    if (nodo.regla === 'id-de-tipo') this.tipos.set(nodo.id, this.idDeTipo(nodo, contexto).tipo);
    else for (const hijo of hijosDe(nodo)) this.tiposDentroDe(hijo, contexto);
  }

  private parametroDePlantilla(parametro: ParametroDePlantilla, deClase: boolean, contexto: Contexto): void {
    if (parametro.parametro !== null) this.parametro(parametro.parametro, contexto);
    if (parametro.nombre === null) return;
    this.ambitos.at(-1)?.set(
      parametro.nombre,
      parametro.forma === 'valor'
        ? { clase: 'abierto' }
        : {
            clase: 'parametro',
            tipo: { clase: 'parametro', nombre: parametro.nombre, deClase, cv: SIN_CV },
          },
    );
  }

  private anotar(
    nombre: string,
    que: ClaseDeDeclarado,
    lectura: Lectura,
    nodo: IdNodo,
    sentencia: IdNodo,
    { enPlantilla, ruta }: Contexto,
    sueltas: readonly string[],
    bits: number | string | null = null,
  ): void {
    this.declarados.push({ nombre, que, lectura, nodo, sentencia, enPlantilla, ruta, sueltas, bits });
  }

  private declaradorCompleto(
    completo: DeclaradorCompleto,
    base: Base,
    especificadores: readonly Especificador[],
    sentencia: IdNodo,
    contexto: Contexto,
  ): void {
    const nombre = nombreDe(completo.declarador)?.nombre ?? '';
    const palabras = especificadores.flatMap((uno) =>
      uno.clase === 'suelto' || uno.clase === 'almacenamiento' ? [uno.palabra] : [],
    );
    const esTypedef = palabras.includes('typedef');
    const especial = this.especial(completo, base, nombre);
    // Una función amiga se declara dentro de la clase y no es suya.
    const amiga = palabras.includes('friend');
    const enClase = !amiga && (contexto.enClase !== null || nombre.includes('::'));
    const anterior = this.errores.length;
    const leida = this.lectura(completo.declarador, base, completo.id, contexto);
    const conLimite = esTypedef ? leida : this.conLimiteDelInicializador(leida, completo);
    // Un objeto `constexpr` es además `const` ([dcl.constexpr] ¶6; en C, §6.7.2 ¶16).
    const lectura =
      palabras.includes('constexpr') && conLimite.tipo !== null
        ? { ...conLimite, tipo: calificar(conLimite.tipo, ['const']) }
        : conLimite;
    const { tipo } = lectura;
    const bits = tipo === null || completo.bits === null ? null : this.bits(completo.bits, tipo, nombre);
    // Un campo de bits sin nombre solo deja un hueco: no declara nada.
    if (completo.declarador.forma === 'hueco') return;
    let que: ClaseDeDeclarado = enClase ? 'miembro' : 'variable';
    if (esTypedef) que = 'alias';
    else if (especial !== null) que = especial;
    else if (tipo?.clase === 'funcion') que = enClase ? 'metodo' : 'funcion';
    if (tipo !== null && this.errores.length === anterior) {
      this.comprobar(tipo, que, completo, palabras, nombre);
    }
    const constante =
      this.lenguaje === 'c' ? palabras.includes('constexpr') : tipo !== null && cvDe(tipo).includes('const');
    // En C, un miembro no tapa a los nombres de fuera: tiene los suyos (§6.2.3 ¶1).
    if (!amiga && !(this.lenguaje === 'c' && contexto.enClase !== null)) {
      const valor = constante ? this.valorDelInicializador(completo) : null;
      const conocido: Conocido = esTypedef
        ? { clase: 'alias', tipo }
        : { clase: 'valor', tipo, valor, constante };
      this.declarar(nombre, conocido, contexto);
    }
    this.anotar(nombre, que, lectura, completo.id, sentencia, contexto, palabras, bits);
    if (completo.inicializador !== null) this.tiposDentroDe(completo.inicializador, contexto);
  }

  /** Los bits de un campo de bits: un número que cabe en su tipo, y el tipo tiene que ser entero. */
  private bits(expresion: Expresion, tipo: Tipo, nombre: string): number | string {
    const escrito = this.analisis.texto.slice(expresion.desde, expresion.hasta);
    const cuantos = this.evaluar(expresion);
    const enC = this.lenguaje === 'c';
    const deEnteros =
      (tipo.clase === 'fundamental' && !/void|float|double/u.test(tipo.nombre)) ||
      (tipo.clase === 'nombrado' && (tipo.clave === 'enum' || tipo.clave === null)) ||
      tipo.clase === 'parametro' ||
      tipo.clase === 'expresion';
    if (!deEnteros) {
      this.error(
        'Un campo de bits guarda un entero o un `enum`, y de ningún otro tipo se puede coger un trozo.',
        enC ? '§6.7.3.2 ¶5' : '[class.bit] ¶1',
        expresion,
      );
      return cuantos ?? escrito;
    }
    if (!enC && nombre === '' && cvDe(tipo).length > 0)
      this.error(
        `Un campo de bits sin nombre solo deja sitio: nadie lo lee ni lo cambia, y en C++ no puede llevar \`${cvDe(tipo).join(' ')}\`.`,
        '[class.bit] ¶2',
        expresion,
      );
    if (cuantos === null) return escrito;
    const ancho = tipo.clase === 'fundamental' ? anchoDe(tipo.nombre) : null;
    if (cuantos < 0)
      this.error(
        'No se pueden ocupar menos de cero bits.',
        enC ? '§6.7.3.2 ¶4' : '[class.bit] ¶1',
        expresion,
      );
    else if (cuantos === 0 && nombre !== '')
      this.error(
        'Con 0 bits el campo no puede llevar nombre: solo sirve para que el siguiente empiece en otro sitio.',
        enC ? '§6.7.3.2 ¶4' : '[class.bit] ¶2',
        expresion,
      );
    else if (enC && ancho !== null && cuantos > ancho)
      this.error(
        `Pide ${cuantos} bits y un \`${escribirTipo(tipo, '', { lenguaje: 'c' })}\` tiene ${ancho}.`,
        '§6.7.3.2 ¶4',
        expresion,
      );
    return cuantos;
  }

  /** Un constructor o un destructor: son funciones que no llevan tipo delante. */
  private especial(
    { declarador }: DeclaradorCompleto,
    base: Base,
    nombre: string,
  ): 'constructor' | 'destructor' | null {
    if (base.nodos.length > 0 || declarador.forma !== 'funcion') return null;
    return nombre.includes('~') ? 'destructor' : 'constructor';
  }

  /** `int a[] = {1, 2, 3};`: los elementos se cuentan en el inicializador ([dcl.array] ¶7). */
  private conLimiteDelInicializador(lectura: Lectura, { inicializador }: DeclaradorCompleto): Lectura {
    const { tipo } = lectura;
    if (tipo?.clase !== 'array' || tipo.limite !== null || inicializador === null) return lectura;
    const { valores, forma } = inicializador;
    const [primero] = valores;
    const deLlaves = forma !== 'parentesis' && primero?.clase === 'llaves' ? primero.elementos : null;
    if (deLlaves?.length === 0) {
      this.error(
        'Unas llaves vacías no tienen nada que contar, y el array tampoco dice cuántos elementos tiene.',
        this.lenguaje === 'c' ? '§6.7.11 ¶4' : '[dcl.init.aggr] ¶10',
        inicializador,
      );
      return { ...lectura, tipo: null };
    }
    let cuantos: number | null = null;
    if (deLlaves !== null || primero?.clase === 'literal')
      cuantos = contarElementos(tipo.de, deLlaves ?? valores, {
        evaluar: (expresion) => this.evaluar(expresion),
        tipoDe: (expresion) => this.tipoDe(expresion),
        datosDe: (clase) => this.datos.get(clase) ?? this.datosDeLaBiblioteca(clase),
      });
    return cuantos === null ? lectura : { ...lectura, tipo: { ...tipo, limite: cuantos } };
  }

  /** Las clases de la biblioteca se construyen con un valor cada una, menos `std::array`, que es un agregado. */
  private datosDeLaBiblioteca(clase: string): Datos | null {
    const nombre = clase.replace(/<.*/su, '');
    const conocida = nombre !== 'std::array' && nombreDeLaBiblioteca(nombre, this.lenguaje) !== null;
    return conocida ? { tipos: [], esUnion: false, esAgregado: false } : null;
  }

  private valorDelInicializador({ inicializador }: DeclaradorCompleto): number | null {
    const [primero] = inicializador?.valores ?? [];
    if (primero === undefined) return null;
    const valor = primero.clase === 'llaves' ? primero.elementos[0] : primero;
    return valor === undefined ? null : this.evaluar(valor);
  }

  /** En C, `auto` con el tipo escrito al lado solo va en una variable de una función, y sola (§6.7.2 ¶4). */
  private puedeSerAuto(que: ClaseDeDeclarado, palabras: readonly string[], sitio: NodoBase): boolean {
    const otra = palabras.find((una) => ['static', 'extern', 'register', 'thread_local'].includes(una));
    if (que === 'variable' && otra === undefined) return true;
    this.error(
      que !== 'variable'
        ? '`auto`, con el tipo escrito, solo dice algo de una variable que se declara dentro de una función.'
        : `\`auto\` y \`${otra ?? ''}\` no van juntos. Con el tipo escrito, los dos son palabras de almacenamiento, y aquí solo cabe una.`,
      que === 'miembro' ? '§6.7.3.2 ¶1' : '§6.7.2 ¶4',
      sitio,
    );
    return false;
  }

  /** Lo que exige la norma de una variable o una función, además de que su tipo exista. */
  private comprobar(
    tipo: Tipo,
    que: ClaseDeDeclarado,
    completo: DeclaradorCompleto,
    palabras: readonly string[],
    nombre: string,
  ): void {
    const sitio = nombreDe(completo.declarador) ?? completo;
    if (que === 'alias') {
      if (completo.inicializador !== null) {
        this.error(
          `\`${nombre}\` es un \`typedef\`: da nombre a un tipo y no puede tener valor.`,
          this.lenguaje === 'c' ? '§6.7.1' : '[dcl.typedef] ¶1',
          completo.inicializador,
        );
      }
      return;
    }
    if (this.lenguaje === 'c' && palabras.includes('auto') && !this.puedeSerAuto(que, palabras, sitio))
      return;
    if (this.lenguaje === 'c' && !this.existeEnC(tipo, que, completo, palabras, nombre)) return;
    const cv = { variable: 'una variable', miembro: 'un miembro' };
    if (tipo.clase === 'funcion') {
      const suelta = que === 'funcion' || palabras.includes('static');
      if (esDeMiembro(tipo) && suelta) {
        this.error(
          `\`${nombre}\` no se llama sobre ningún objeto, así que no puede llevar \`const\` ni \`&\` detrás de sus parámetros: esas marcas hablan del objeto.`,
          '[dcl.fct] ¶10',
          sitio,
        );
      }
      return;
    }
    if (que !== 'variable' && que !== 'miembro') return;
    // Un dato `static` se define fuera de la clase: dentro solo se anuncia ([class.static.data] ¶3).
    const deTodos =
      que === 'miembro' &&
      palabras.includes('static') &&
      !palabras.includes('inline') &&
      !palabras.includes('constexpr') &&
      completo.inicializador === null;
    if (deTodos && !esVoid(tipo)) return;
    const anuncia = palabras.includes(ALMACENAMIENTO_QUE_ANUNCIA) && completo.inicializador === null;
    // En C, `extern void x;` vale: anuncia algo de lo que no se sabe el tipo. Nadie lo usa.
    if (anuncia && this.lenguaje === 'c') return;
    if (esVoid(tipo)) {
      this.error(
        `\`${nombre}\` sería ${cv[que]} de tipo \`void\`, que no tiene valores ni ocupa nada. Un \`void*\` sí se puede declarar.`,
        this.lenguaje === 'c' ? (que === 'miembro' ? '§6.7.3.2 ¶3' : '§6.7.1') : '[basic.types.general] ¶5',
        sitio,
      );
      return;
    }
    const conMarcador = marcadorDe(tipo);
    if (conMarcador !== null) {
      if (tipo.clase === 'array') {
        this.error(
          '`auto` no puede deducir un array entero.',
          this.lenguaje === 'c' ? '§6.7.10' : '[dcl.type.auto.deduct] ¶2',
          sitio,
        );
      } else if (completo.inicializador === null) {
        this.error(
          `\`${nombre}\` se declara con \`${conMarcador}\` y no tiene inicializador: no hay de dónde sacar el tipo.`,
          this.lenguaje === 'c' ? '§6.7.10' : '[dcl.spec.auto.general] ¶4',
          sitio,
        );
      }
      return;
    }
    if (anuncia) return;
    const incompleto = this.sinCompletar(tipo);
    if (incompleto !== null) {
      this.error(
        que === 'miembro' && this.abiertas.includes(incompleto)
          ? `Un \`${incompleto}\` no cabe dentro de otro \`${incompleto}\`, porque llevaría otro dentro, y ese otro, sin acabar nunca. Lo que cabe es un puntero: \`${incompleto} *${nombre};\`.`
          : `\`${incompleto}\` solo está anunciado: sin su definición no se sabe cuánto ocupa \`${nombre}\`.`,
        que === 'miembro'
          ? this.lenguaje === 'c'
            ? '§6.7.3.2 ¶3'
            : '[class.mem.general] ¶16'
          : this.lenguaje === 'c'
            ? '§6.7.1'
            : '[basic.def] ¶5',
        sitio,
      );
      return;
    }
    if (que === 'miembro' && tipo.clase === 'array' && tipo.limite === null && this.lenguaje === 'cpp') {
      this.error(
        `Falta el tamaño de \`${nombre}\`: un miembro ocupa su sitio dentro de cada objeto, y hay que saber cuánto.`,
        '[class.mem.general] ¶16',
        sitio,
      );
      return;
    }
    if (completo.inicializador !== null || que === 'miembro') return;
    if (tipo.clase === 'referencia') {
      this.error(
        `\`${nombre}\` es una referencia y no dice a qué objeto nombra: una referencia se liga al declararla.`,
        '[dcl.ref] ¶5',
        sitio,
      );
    } else if (tipo.clase === 'array' && tipo.limite === null && this.lenguaje === 'cpp') {
      this.error(
        `Falta el tamaño de \`${nombre}\`: no lo pone entre los corchetes ni hay inicializador del que contarlo.`,
        '[dcl.array] ¶7',
        sitio,
      );
    } else if (this.lenguaje === 'cpp' && cvDe(tipo).includes('const') && !this.naceConValor(tipo)) {
      this.error(
        `\`${nombre}\` es \`const\` y no tiene valor inicial: ya no habría manera de dárselo.`,
        '[dcl.init.general] ¶8',
        sitio,
      );
    }
  }

  /** Una función con su cuerpo tiene que decir todos los tamaños de sus parámetros (§6.7.7.3 ¶4). */
  private sinAsteriscos(declarador: Declarador): void {
    if (declarador.forma === 'nombre' || declarador.forma === 'hueco') return;
    this.sinAsteriscos(declarador.dentro);
    if (declarador.forma !== 'funcion' || nombreDe(declarador.dentro) === null) return;
    for (const { declarador: suyo } of declarador.parametros) {
      for (let capa = suyo; capa.forma !== 'nombre' && capa.forma !== 'hueco'; capa = capa.dentro)
        if (capa.forma === 'array' && capa.variable)
          this.error(
            '`[*]` deja el tamaño sin decir, y solo vale en una función que se anuncia. Esta lleva su cuerpo.',
            '§6.7.7.3 ¶4',
            this.sitioDe(capa),
          );
    }
  }

  /** Lo que C no tiene, aunque C++ sí, y lo que solo pasa en C: los tamaños que se deciden al ejecutar. */
  private existeEnC(
    tipo: Tipo,
    que: ClaseDeDeclarado,
    completo: DeclaradorCompleto,
    palabras: readonly string[],
    nombre: string,
  ): boolean {
    const sitio = nombreDe(completo.declarador) ?? completo;
    const anterior = this.errores.length;
    if (que === 'metodo') {
      this.error(
        `Una estructura de C no tiene funciones dentro. Sí puede guardar un puntero a una: \`int (*${nombre})(void);\`.`,
        '§6.7.3.2 ¶3',
        sitio,
      );
    } else if (que === 'miembro' && palabras.length > 0) {
      this.error(`En C un miembro no lleva \`${palabras.join(' ')}\`.`, '§6.7.3.2 ¶1', sitio);
    } else if (que === 'miembro' && completo.inicializador !== null) {
      this.error(
        'En C los miembros no llevan valor inicial. Se le da a la variable: `struct S s = {3};`.',
        '§6.7.3.2 ¶1',
        completo.inicializador,
      );
    } else if (que === 'miembro' && tipo.clase === 'nombrado' && this.conCola.has(identidadDe(tipo))) {
      this.error(
        `\`${tipo.nombre}\` acaba en un array sin tamaño, y no puede ser un miembro de otra estructura.`,
        '§6.7.3.2 ¶3',
        sitio,
      );
    } else if (marcadorDe(tipo) !== null && tipo.clase !== 'marcador') {
      this.error(
        'En C, con `auto` se escribe el nombre a secas: sin `*`, sin corchetes y sin paréntesis de función.',
        '§6.7.10 ¶2',
        sitio,
      );
    } else if (tipo.clase === 'marcador' && completo.inicializador?.valores[0]?.clase === 'llaves') {
      this.error(
        'Con `auto`, detrás del `=` va un valor. De unas llaves no se saca ningún tipo.',
        '§6.7.10 ¶2',
        completo.inicializador,
      );
    }
    if (completo.definicion?.forma === 'cuerpo') this.sinAsteriscos(completo.declarador);
    if (this.errores.length > anterior) return false;
    return this.puedeVariar(tipo, que, completo, palabras, nombre);
  }

  /** Un tamaño que se decide al ejecutar solo vale para una variable de dentro de una función (§6.7.7.3 ¶2). */
  private puedeVariar(
    tipo: Tipo,
    que: ClaseDeDeclarado,
    completo: DeclaradorCompleto,
    palabras: readonly string[],
    nombre: string,
  ): boolean {
    const tamano = tamanoVariable(tipo);
    if (tamano === null) return true;
    const sitio = nombreDe(completo.declarador) ?? completo;
    const alEjecutar = `el tamaño \`${tamano}\` no se sabe hasta que el programa llega aquí`;
    const esArray = tipo.clase === 'array' && suTamanoVaria(tipo);
    const deSiempre =
      palabras.includes('constexpr') ||
      (esArray && (palabras.includes('static') || palabras.includes('thread_local')));
    if (que === 'miembro') {
      this.error(
        `\`${nombre}\` ocupa siempre lo mismo dentro de su estructura, y ${alEjecutar}.`,
        '§6.7.3.2 ¶11',
        sitio,
      );
    } else if (que === 'funcion' || palabras.includes('extern')) {
      this.error(`\`${nombre}\` se puede usar desde otros archivos, y ${alEjecutar}.`, '§6.7.7.3 ¶2', sitio);
    } else if (deSiempre) {
      this.error(
        `Lo que es \`static\` o \`constexpr\` tiene su sitio antes de que el programa empiece, y ${alEjecutar}.`,
        palabras.includes('constexpr') ? '§6.7.2 ¶5' : '§6.7.7.3 ¶2',
        sitio,
      );
    } else if (esArray && completo.inicializador !== null) {
      const [valor] = completo.inicializador.valores;
      if (valor?.clase === 'llaves' && valor.elementos.length === 0) return true;
      this.error(
        `A un array de tamaño variable solo se le pueden dar unas llaves vacías: ${alEjecutar}, y no se sabe cuántos valores le caben.`,
        '§6.7.11 ¶4',
        completo.inicializador,
      );
    } else return true;
    return false;
  }

  /** La clase que falta por definir para saber cuánto ocupa el tipo, o `null` si no falta ninguna. */
  private sinCompletar(tipo: Tipo): string | null {
    if (tipo.clase === 'array') return this.sinCompletar(tipo.de);
    const { clase } = tipo;
    return clase === 'nombrado' && !tipo.completo && !this.completas.has(identidadDe(tipo))
      ? tipo.nombre
      : null;
  }

  /** ¿Tiene su clase un constructor que le dé valor cuando nadie se lo da? De las que no se conocen, se supone. */
  private naceConValor(tipo: Tipo): boolean {
    if (tipo.clase === 'array') return this.naceConValor(tipo.de);
    if (tipo.clase === 'nombrado')
      return tipo.clave !== 'enum' && !this.sinValorInicial.has(identidadDe(tipo));
    return tipo.clase === 'parametro' || tipo.clase === 'expresion';
  }

  // ─── Especificadores ────────────────────────────────────────────────────────────────────────

  base(especificadores: readonly Especificador[], contexto: Contexto): Base {
    let cv: Cv = SIN_CV;
    const palabras: string[] = [];
    const nodos: IdNodo[] = [];
    let nombrado: { tipo: Tipo | null; escrito: string; alias: Tipo | null } | null = null;
    for (const uno of especificadores) {
      if (uno.clase === 'suelto' || uno.clase === 'almacenamiento' || uno.clase === 'atributo') continue;
      nodos.push(uno.id);
      if (uno.clase === 'calificador') cv = unirCv(cv, [uno.palabra]);
      else if (uno.clase === 'tipo') palabras.push(uno.palabra);
      else nombrado = this.nombrado(uno, contexto);
    }
    const prefijo = cv.map((cual) => `${cual} `).join('');
    if (nombrado !== null) {
      if (palabras.length > 0) {
        const [primera] = especificadores;
        this.error(
          `\`${palabras.join(' ')}\` y \`${nombrado.escrito}\` son dos tipos, y una declaración empieza por uno solo.`,
          this.lenguaje === 'c' ? '§6.7.3' : '[dcl.type.general] ¶2',
          { desde: primera?.desde ?? 0, hasta: especificadores.at(-1)?.hasta ?? 0 },
        );
        return { tipo: null, escrito: prefijo + nombrado.escrito, alias: null, nodos };
      }
      if (nombrado.tipo !== null) this.comprobarCalificadores(nombrado.tipo, cv, especificadores);
      return {
        tipo: nombrado.tipo === null ? null : calificar(nombrado.tipo, cv),
        escrito: prefijo + nombrado.escrito,
        alias: nombrado.alias,
        nodos,
      };
    }
    if (palabras.length === 0) {
      // Un constructor: no lleva tipo delante.
      if (nodos.length > 0) this.sinTipo(especificadores);
      return { tipo: null, escrito: prefijo.trim(), alias: null, nodos };
    }
    const nombre = this.tipoDePalabras(palabras);
    if (nombre === null) {
      this.error(
        `\`${palabras.join(' ')}\` no es ningún tipo: esas palabras no se pueden juntar.`,
        this.lenguaje === 'c' ? '§6.7.3.1' : '[dcl.type.simple] ¶3',
        { desde: especificadores[0]?.desde ?? 0, hasta: especificadores.at(-1)?.hasta ?? 0 },
      );
      return { tipo: null, escrito: prefijo + palabras.join(' '), alias: null, nodos };
    }
    this.comprobarCalificadores(fundamental(nombre), cv, especificadores);
    this.comprobarBits(nombre, especificadores);
    return { tipo: fundamental(nombre, cv), escrito: prefijo + nombre, alias: null, nodos };
  }

  /** Con signo hace falta un bit para él y otro para el número. */
  private comprobarBits(nombre: string, especificadores: readonly Especificador[]): void {
    const escritos = /_BitInt\((\d+)\)/u.exec(nombre)?.[1];
    const minimo = nombre.startsWith('unsigned') ? 1 : 2;
    if (escritos === undefined || Number(escritos) >= minimo) return;
    this.error(
      minimo === 2
        ? 'Un `_BitInt` con signo tiene al menos 2 bits: uno es para el signo.'
        : 'Un entero tiene al menos 1 bit.',
      '§6.7.3.1 ¶4',
      { desde: especificadores[0]?.desde ?? 0, hasta: especificadores.at(-1)?.hasta ?? 0 },
    );
  }

  /** En C, `restrict` es solo para punteros a objetos, y una función no se puede calificar. */
  private comprobarCalificadores(tipo: Tipo, cv: Cv, especificadores: readonly Especificador[]): void {
    if (this.lenguaje !== 'c' || cv.length === 0) return;
    const sitio = { desde: especificadores[0]?.desde ?? 0, hasta: especificadores.at(-1)?.hasta ?? 0 };
    if (tipo.clase === 'funcion') {
      this.error(
        `Calificar una función con \`${cv.join(' ')}\` no tiene ningún significado definido en C.`,
        '§6.7.4.1 ¶10',
        sitio,
      );
    } else if (cv.includes('restrict') && (tipo.clase !== 'puntero' || tipo.a.clase === 'funcion')) {
      this.error('`restrict` solo puede calificar a un puntero a un objeto.', '§6.7.4.1 ¶2', sitio);
    }
  }

  private sinTipo(especificadores: readonly Especificador[]): void {
    this.error(
      'Falta el tipo: aquí solo hay calificadores, y no se sabe a qué califican.',
      this.lenguaje === 'c' ? '§6.7.3' : '[dcl.type.general] ¶3',
      { desde: especificadores[0]?.desde ?? 0, hasta: especificadores.at(-1)?.hasta ?? 0 },
    );
  }

  private tipoDePalabras(palabras: readonly string[]): string | null {
    const [primera = ''] = palabras.filter((palabra) => palabra.startsWith('_BitInt'));
    if (primera !== '') {
      const signo = palabras.filter((palabra) => palabra !== primera).join(' ');
      const normal = primera.replace(/\s+/gu, '');
      if (signo === '' || signo === 'signed') return normal;
      return signo === 'unsigned' ? `unsigned ${normal}` : null;
    }
    return COMBINACIONES[[...palabras].sort().join(' ')] ?? null;
  }

  private nombrado(
    uno: Exclude<Especificador, { clase: 'suelto' | 'almacenamiento' | 'atributo' | 'calificador' | 'tipo' }>,
    contexto: Contexto,
  ): { tipo: Tipo | null; escrito: string; alias: Tipo | null } {
    if (uno.clase === 'marcador') {
      const escrito = uno.concepto === null ? uno.forma : `${uno.concepto} ${uno.forma}`;
      return {
        tipo: { clase: 'marcador', forma: uno.forma, concepto: uno.concepto, cv: SIN_CV },
        escrito,
        alias: null,
      };
    }
    if (uno.clase === 'decltype') {
      const escrito = this.analisis.texto.slice(uno.desde, uno.hasta).replace(/\s+/gu, ' ');
      const tipo =
        uno.tipo === null
          ? this.tipoDeExpresion(uno.expresion, escrito)
          : this.idDeTipo(uno.tipo, contexto).tipo;
      if (uno.palabra === 'typeof_unqual') return { tipo: tipo && sinCv(tipo), escrito, alias: null };
      if (uno.palabra === '_Atomic') return { tipo: this.atomico(tipo, uno), escrito, alias: null };
      return { tipo, escrito, alias: tipo?.clase === 'expresion' ? null : tipo };
    }
    if (uno.clave !== null) return { ...this.clase(uno, contexto), alias: null };
    return this.nombreDeTipo(uno.nombre, uno.dependiente);
  }

  /** `_Atomic(T)`: la versión atómica de `T`, que tiene que ser un tipo sin calificar (§6.7.3.5 ¶3). */
  private atomico(tipo: Tipo | null, sitio: NodoBase): Tipo | null {
    if (tipo === null) return null;
    if (tipo.clase === 'array' || tipo.clase === 'funcion' || cvDe(tipo).length > 0) {
      this.error(
        'Entre los paréntesis de `_Atomic` no puede ir un array, ni una función, ni un tipo con calificadores.',
        '§6.7.3.5 ¶3',
        sitio,
      );
      return null;
    }
    return calificar(tipo, ['_Atomic']);
  }

  /** `struct S`, con su definición o sin ella. */
  private clase(
    {
      id,
      nombre,
      clave,
      bases,
      miembros,
      enumeradores,
      conAmbito,
    }: Extract<Especificador, { clase: 'nombre' }>,
    contexto: Contexto,
  ): { tipo: Tipo; escrito: string } {
    const llamada = nombre === '' ? '(sin nombre)' : nombre;
    const conClave = this.lenguaje === 'c' ? `${clave ?? ''} ${llamada}` : llamada;
    const anterior = this.buscar(conClave);
    // `struct S` a secas, si `S` ya es una clase, es esa misma ([basic.lookup.elab] ¶2).
    if (miembros === null && enumeradores === null && anterior?.clase === 'clase')
      return { tipo: anterior.tipo, escrito: conClave };
    // Un `struct D*` dentro de una clase anuncia una clase de fuera ([dcl.type.elab] ¶3). En C, hasta la que
    // se define dentro de otra es como si estuviera fuera.
    const deDentro = miembros !== null || enumeradores !== null || contexto.anuncia;
    const completo = this.lenguaje === 'cpp' && deDentro ? contexto.ruta + llamada : conClave;
    // Mientras se leen sus miembros, la clase aún no está completa ([class.mem.general] ¶6; en C, §6.7.3.2 ¶10).
    const yaCompleta = miembros === null && (clave === 'enum' || this.completas.has(completo));
    const tipo: Nombrado = {
      clase: 'nombrado',
      nombre: completo,
      clave,
      completo: yaCompleta,
      cv: SIN_CV,
      ...(conAmbito ? { conAmbito } : {}),
      ...(nombre === '' ? { definidaEn: id } : {}),
    };
    if (nombre !== '') {
      if (anterior?.clase === 'clase' && anterior.tipo.nombre === completo) this.completar(tipo);
      else if (deDentro) this.declarar(conClave, { clase: 'clase', tipo }, contexto);
      else this.ambitos[0]?.set(conClave, { clase: 'clase', tipo });
    }
    if (enumeradores !== null) this.valoresDelEnum(enumeradores, tipo, conAmbito, contexto);
    if (this.lenguaje === 'c' && (miembros ?? enumeradores)?.length === 0) this.vacia(clave, id);
    if (miembros === null) return { tipo, escrito: conClave };
    if (this.lenguaje === 'cpp') this.ambitos.push(new Map<string, Conocido>());
    this.abiertas.push(completo);
    const antes = this.declarados.length;
    for (const miembro of miembros)
      this.sentencia(miembro, { ...contexto, enClase: nombre, ruta: `${completo}::`, anuncia: false });
    this.abiertas.pop();
    const suyas = this.declarados.slice(antes).filter(({ ruta }) => ruta === `${completo}::`);
    if (dejaDatosSinValor(miembros, suyas)) this.sinValorInicial.add(identidadDe(tipo));
    this.guardarDatos(identidadDe(tipo), clave ?? 'struct', bases, miembros, suyas);
    // Desde fuera, lo de dentro se nombra con la clase delante: `S::T::tipo`.
    const interiores =
      (this.lenguaje === 'cpp' ? this.ambitos.pop() : undefined) ?? new Map<string, Conocido>();
    for (const [suyo, conocido] of interiores) this.ambitos.at(-1)?.set(`${nombre}::${suyo}`, conocido);
    const acabado: Nombrado = { ...tipo, completo: true };
    this.completas.add(identidadDe(tipo));
    this.completar(acabado);
    return { tipo: acabado, escrito: conClave };
  }

  /** En C no hay estructuras ni `enum` sin nada dentro. */
  private vacia(clave: ClaveDeClase | null, nodo: IdNodo): void {
    const suyo = this.analisis.nodos[nodo] ?? { desde: 0, hasta: 0 };
    // Si dentro había algo que no se ha podido leer, ya se ha dicho, y vacía no está.
    if (this.analisis.errores.some(({ desde, hasta }) => desde >= suyo.desde && hasta <= suyo.hasta)) return;
    this.error(
      clave === 'enum'
        ? 'En C, un `enum` tiene al menos un nombre dentro.'
        : 'En C, una estructura o una unión tiene al menos un miembro. La vacía es de C++.',
      clave === 'enum' ? '§6.7.3.3 ¶1' : '§6.7.3.2 ¶1',
      suyo,
    );
  }

  /** Lo que habrá que saber de la clase cuando se use: sus datos, y si algo impide escribir en ella entera. */
  private guardarDatos(
    cual: string,
    clave: ClaveDeClase,
    bases: readonly string[],
    miembros: readonly Sentencia[],
    declarados: readonly Declarado[],
  ): void {
    const datos = declarados.filter(({ que, sueltas }) => que === 'miembro' && !sueltas.includes('static'));
    const deFuera = clave === 'class' ? 'private' : 'public';
    let acceso = deFuera;
    let ocultos = false;
    for (const miembro of miembros) {
      if (miembro.clase === 'etiqueta') acceso = /^\w+/u.exec(miembro.palabra)?.[0] ?? acceso;
      else if (acceso !== 'public' && datos.some(({ sentencia }) => sentencia === miembro.id)) ocultos = true;
    }
    const conFunciones = declarados.some(
      ({ que, sueltas }) => que === 'constructor' || sueltas.includes('virtual'),
    );
    const sinNombre = miembros.some(
      (uno) =>
        uno.clase === 'declaracion' &&
        uno.declaradores.length === 0 &&
        uno.especificadores.some((suyo) => suyo.clase === 'nombre' && suyo.nombre === ''),
    );
    this.datos.set(cual, {
      // De una estructura sin nombre metida dentro, o de una clase base, no se siguen los datos.
      tipos: sinNombre || bases.length > 0 ? [null] : datos.map(({ lectura }) => lectura.tipo),
      esUnion: clave === 'union',
      esAgregado: !ocultos && !conFunciones,
    });
    if (this.lenguaje === 'c') this.comprobarCola(cual, clave, datos);
    const candado = this.candadoDe(bases, miembros, declarados, datos);
    if (candado !== null) this.candados.set(cual, candado);
  }

  /** En C, solo el último miembro puede ser un array sin tamaño, y tiene que llevar otro delante (§6.7.3.2 ¶3). */
  private comprobarCola(cual: string, clave: ClaveDeClase, datos: readonly Declarado[]): void {
    for (const [posicion, { nombre, lectura, nodo }] of datos.entries()) {
      const { tipo } = lectura;
      if (tipo?.clase === 'array' && tipo.limite === null) {
        const ultimo = posicion === datos.length - 1;
        if (ultimo && posicion > 0 && clave !== 'union') this.conCola.add(cual);
        else
          this.error(
            clave === 'union' || !ultimo
              ? `\`${nombre}\` no dice cuántos elementos tiene, y eso solo se le deja al último miembro de una estructura: detrás de él no se sabría dónde empieza otro.`
              : `\`${nombre}\` no dice cuántos elementos tiene, y así la estructura no tendría ningún tamaño: hace falta otro miembro delante.`,
            '§6.7.3.2 ¶3',
            this.analisis.nodos[nodo] ?? { desde: 0, hasta: 0 },
          );
      }
    }
  }

  /** Qué impide dar un valor nuevo a un objeto entero (§6.3.2.1 ¶1; en C++, [class.copy.assign] ¶2 y ¶7). */
  private candadoDe(
    bases: readonly string[],
    miembros: readonly Sentencia[],
    declarados: readonly Declarado[],
    datos: readonly Declarado[],
  ): Candado | null {
    const completos = miembros.flatMap((uno) => (uno.clase === 'declaracion' ? uno.declaradores : []));
    const asignaciones = declarados.filter(
      ({ que, nombre }) => que === 'metodo' && /^operator\s*=$/u.test(nombre),
    );
    const libre =
      datos.find(({ lectura: { tipo } }) => {
        const suelto = tipo?.clase === 'fundamental' || tipo?.clase === 'puntero';
        return suelto && !tipo.cv.includes('const');
      })?.nombre ?? null;
    const borrada = ({ nodo }: Declarado) =>
      completos.find(({ id }) => id === nodo)?.definicion?.forma === 'delete';
    if (asignaciones.some((una) => !borrada(una))) return null;
    // Quien escribe el movimiento y no la asignación se queda sin ella ([class.copy.assign] ¶2).
    const soloSeMueve = declarados.some(
      ({ que, lectura }) => que === 'constructor' && esDeMovimiento(lectura.tipo),
    );
    if (asignaciones.length > 0 || soloSeMueve) return { miembro: '', causa: 'operador', libre };
    for (const { nombre, lectura } of datos) {
      const { tipo } = lectura;
      if (tipo?.clase === 'referencia') return { miembro: nombre, causa: 'referencia', libre };
      if (tipo !== null && cvDe(tipo).includes('const')) return { miembro: nombre, causa: 'const', libre };
      const dentro = tipo === null ? undefined : this.candados.get(claseDe(tipo) ?? '');
      if (dentro !== undefined)
        return { ...dentro, miembro: [nombre, dentro.miembro].filter((uno) => uno !== '').join('.'), libre };
    }
    const suelto = this.candadoSinNombre(miembros);
    if (suelto !== null) return { ...suelto, libre: libre ?? suelto.libre };
    const heredado = bases.map((base) => this.candados.get(base)).find((uno) => uno !== undefined);
    return heredado === undefined ? null : { ...heredado, libre: libre ?? heredado.libre };
  }

  /**
   * El `const` de lo que no tiene nombre: los miembros de una estructura sin nombre, que se usan como si fueran
   * de la de fuera (§6.7.3.2 ¶15), o el relleno de `const int : 3;`.
   */
  private candadoSinNombre(miembros: readonly Sentencia[]): Candado | null {
    for (const miembro of miembros) {
      if (miembro.clase !== 'declaracion') continue;
      const { especificadores, declaradores } = miembro;
      const [clase] = especificadores.filter((uno) => uno.clase === 'nombre' && uno.miembros !== null);
      const dentro = clase === undefined ? undefined : this.candados.get(clase.id);
      if (declaradores.length === 0 && dentro !== undefined) return dentro;
      const esConst = especificadores.some((uno) => uno.clase === 'calificador' && uno.palabra === 'const');
      if (
        esConst &&
        declaradores.some(({ declarador, bits }) => bits !== null && nombreDe(declarador) === null)
      )
        return { miembro: '', causa: 'const', libre: null };
    }
    return null;
  }

  /** Cada nombre vale lo que diga su `=`, o uno más que el anterior ([dcl.enum] ¶2). */
  /** Se llaman `E::rojo`, y sin `class` también `rojo` a secas ([dcl.enum] ¶4). */
  private valoresDelEnum(
    lista: readonly Enumerador[],
    tipo: Nombrado,
    conAmbito: boolean,
    contexto: Contexto,
  ): void {
    let siguiente: number | null = 0;
    for (const { nombre, valor } of lista) {
      if (valor !== null) siguiente = this.evaluar(valor);
      this.enumeradores.set(`${tipo.nombre}::${nombre}`, tipo);
      if (!conAmbito) {
        this.enumeradores.set(`${contexto.ruta}${nombre}`, tipo);
        this.declarar(nombre, { clase: 'valor', tipo, valor: siguiente, constante: true }, contexto);
      }
      if (siguiente !== null) siguiente += 1;
    }
  }

  /** La clase ya está definida: lo que se sabe de ella cambia en todos los sitios donde se nombra. */
  private completar(tipo: Nombrado): void {
    for (const ambito of this.ambitos) {
      for (const [clave, conocido] of ambito) {
        if (conocido.clase === 'clase' && conocido.tipo.nombre === tipo.nombre)
          ambito.set(clave, { clase: 'clase', tipo });
      }
    }
  }

  private nombreDeTipo(
    nombre: string,
    dependiente: boolean,
  ): { tipo: Tipo | null; escrito: string; alias: Tipo | null } {
    const normal = nombre
      .replace(/^::/u, '')
      .replace(/\s*([<>,])\s*/gu, '$1')
      .replace(/,/gu, ', ');
    const conocido = dependiente ? null : this.buscar(normal);
    if (conocido?.clase === 'alias') return { tipo: conocido.tipo, escrito: normal, alias: conocido.tipo };
    if (conocido?.clase === 'clase') {
      return { tipo: conocido.tipo, escrito: normal, alias: null };
    }
    if (conocido?.clase === 'parametro') return { tipo: conocido.tipo, escrito: normal, alias: null };
    const sinonimo = SINONIMOS_DE_LA_BIBLIOTECA[normal];
    if (sinonimo !== undefined) {
      const tipo = fundamental(sinonimo);
      return { tipo, escrito: normal, alias: tipo };
    }
    const escrito = dependiente ? `typename ${normal}` : normal;
    return {
      tipo: { clase: 'nombrado', nombre: escrito, clave: null, completo: true, cv: SIN_CV },
      escrito,
      alias: null,
    };
  }

  /**
   * El tipo que da `decltype(e)`. De un nombre solo, el que se declaró; entre paréntesis, una referencia
   * a lvalue ([dcl.type.decltype] ¶1). De lo demás no se calcula aquí.
   */
  private tipoDeExpresion(expresion: Expresion | null, escrito: string): Tipo | null {
    if (expresion === null) return { clase: 'expresion', texto: escrito, cv: SIN_CV };
    const opaco: Tipo = { clase: 'expresion', texto: escrito, de: expresion.id, cv: SIN_CV };
    const entreParentesis = expresion.clase === 'parentesis';
    let dentro = expresion;
    while (dentro.clase === 'parentesis') dentro = dentro.dentro;
    if (dentro.clase !== 'nombre') return opaco;
    const conocido = this.buscar(dentro.nombre);
    if (conocido?.clase !== 'valor' || conocido.tipo === null || marcadorDe(conocido.tipo) !== null)
      return opaco;
    // `decltype(x)` con `T x` depende de `T`, y no es lo mismo que escribir `T` ([temp.type] ¶4).
    if (this.nombraUnHueco(conocido.tipo)) return opaco;
    if (!entreParentesis || escrito.startsWith('typeof')) return conocido.tipo;
    const referencia = referenciaA(conocido.tipo, 'lvalue', this.lenguaje);
    return referencia.ok ? referencia.tipo : opaco;
  }

  private nombraUnHueco(tipo: Tipo): boolean {
    const huecos = this.ambitos.flatMap((ambito) =>
      [...ambito].flatMap(([nombre, { clase }]) => (clase === 'parametro' ? [nombre] : [])),
    );
    return huecosDe(tipo, new Set(huecos)).size > 0;
  }

  // ─── Declaradores ───────────────────────────────────────────────────────────────────────────

  idDeTipo(id: IdDeTipo, contexto: Contexto): Lectura {
    return this.lectura(id.declarador, this.base(id.especificadores, contexto), id.id, contexto);
  }

  private lectura(
    declarador: Declarador,
    base: Base,
    nodo: IdNodo,
    contexto: Contexto,
    esParametro = false,
  ): Lectura {
    // La cadena del árbol va de fuera hacia dentro: la capa pegada al nombre es la última.
    const deFueraADentro: { capa: Capa; declarador: Declarador }[] = [];
    let actual = declarador;
    while (actual.forma !== 'nombre' && actual.forma !== 'hueco') {
      const capa = this.capa(actual, contexto);
      if (capa !== null) deFueraADentro.push({ capa, declarador: actual });
      actual = actual.dentro;
    }
    if (this.lenguaje === 'c') {
      const cercana = deFueraADentro.at(-1)?.declarador;
      for (const { declarador: suyo } of deFueraADentro) {
        if (suyo.forma === 'array' && !(esParametro && suyo === cercana)) this.sinPalabrasDentro(suyo);
        if (suyo.forma === 'array' && suyo.variable && !contexto.enParametros) this.sinAsterisco(suyo);
      }
    }
    let { tipo } = base;
    const esEspecial = base.tipo === null && base.nodos.length === 0;
    let anterior: Capa | null = null;
    // Una estructura que acaba en un array sin tamaño no se puede repetir (§6.7.3.2 ¶3).
    const cola = deFueraADentro[0];
    if (tipo?.clase === 'nombrado' && this.conCola.has(identidadDe(tipo)) && cola?.capa.clase === 'array') {
      this.error(
        `\`${tipo.nombre}\` acaba en un array sin tamaño, y así no se puede poner uno detrás de otro.`,
        '§6.7.3.2 ¶3',
        this.sitioDe(cola.declarador),
      );
      return { capas: deFueraADentro.map(({ capa }) => capa).reverse(), base, tipo: null, nodo };
    }
    for (const { capa, declarador: suyo } of deFueraADentro) {
      if (tipo === null && !(esEspecial && capa.clase === 'funcion')) break;
      const construido: Construido =
        capa.clase === 'referencia' && anterior?.clase === 'referencia'
          ? REFERENCIA_A_REFERENCIA
          : this.aplicar(capa, tipo);
      anterior = capa;
      if (!construido.ok) {
        this.error(construido.prohibicion.mensaje, construido.prohibicion.regla, this.sitioDe(suyo));
        tipo = null;
        break;
      }
      ({ tipo } = construido);
    }
    if (tipo !== null) tipo = this.sinDecltypeAutoMezclado(tipo, declarador);
    return { capas: deFueraADentro.map(({ capa }) => capa).reverse(), base, tipo, nodo };
  }

  /** `[static 3]` y `[const 3]` hablan del puntero en el que se convierte un parámetro (§6.7.7.3 ¶1). */
  private sinPalabrasDentro(array: DeclaradorArray): void {
    if (!array.estatico && array.calificadores.length === 0) return;
    const cual = array.estatico ? 'static' : (array.calificadores[0] ?? '');
    const promete = array.estatico
      ? 'Ahí promete que quien llame dará al menos esos elementos.'
      : 'Ahí califica al puntero en el que se convierte el parámetro.';
    this.error(
      `\`${cual}\` entre los corchetes solo vale en un parámetro, y solo en el corchete más cercano al nombre. ${promete}`,
      '§6.7.7.3 ¶1',
      this.sitioDe(array),
    );
  }

  private sinAsterisco(array: DeclaradorArray): void {
    this.error(
      '`[*]` dice que el tamaño se decidirá al ejecutar y no dice cuál es. Solo vale en los parámetros de una función que se anuncia.',
      '§6.7.7.3 ¶4',
      this.sitioDe(array),
    );
  }

  /** `decltype(auto)` va solo: ni `*`, ni `&`, ni `const` ([dcl.type.auto.deduct] ¶4). */
  private sinDecltypeAutoMezclado(tipo: Tipo, declarador: Declarador): Tipo | null {
    const donde = tipo.clase === 'funcion' && tipo.devuelve !== null ? tipo.devuelve : tipo;
    if (marcadorDe(donde) !== 'decltype(auto)') return tipo;
    if (donde.clase === 'marcador' && donde.cv.length === 0) return tipo;
    this.error(
      '`decltype(auto)` va solo, sin `const`, `*` ni `&`: el tipo entero se copia del inicializador.',
      '[dcl.type.auto.deduct] ¶4',
      declarador,
    );
    return null;
  }

  private capa(declarador: Declarador, contexto: Contexto): Capa | null {
    const nodo = declarador.id;
    switch (declarador.forma) {
      case 'nombre':
      case 'hueco':
      case 'parentesis':
        return null;
      case 'puntero':
        return { clase: 'puntero', cv: unirCv(declarador.calificadores, SIN_CV), nodo };
      case 'referencia':
        return { clase: 'referencia', valor: declarador.valor, nodo };
      case 'miembro':
        return { clase: 'miembro', de: declarador.clase, cv: unirCv(declarador.calificadores, SIN_CV), nodo };
      case 'array':
        return {
          clase: 'array',
          limite: declarador.variable ? { variable: '*' } : this.limite(declarador.limite),
          cv: unirCv(declarador.calificadores, SIN_CV),
          noBasta: declarador.limite === null ? null : this.constanteQueNoBasta(declarador.limite),
          nodo,
        };
      case 'funcion':
        return this.capaDeFuncion(declarador, contexto);
    }
  }

  private capaDeFuncion(funcion: DeclaradorFuncion, contexto: Contexto): CapaFuncion {
    this.ambitos.push(new Map<string, Conocido>());
    const dentro = { ...contexto, enParametros: true };
    const leidos = funcion.parametros.map((parametro) => this.parametro(parametro, dentro));
    // Un único parámetro `void` sin nombre, aunque venga de un alias, es no recibir nada ([dcl.fct] ¶4).
    const [unico] = leidos;
    const soloVoid =
      leidos.length === 1 && !funcion.variadica && unico?.nombre === null && esVoidSinCv(unico.lectura.tipo);
    if (!soloVoid) {
      funcion.parametros.forEach((parametro, posicion) => {
        const { tipo } = leidos[posicion]?.lectura ?? { tipo: null };
        if (tipo !== null && esVoid(tipo)) {
          this.error(
            'Un parámetro no puede ser `void`. Para decir que no recibe nada se deja vacío, o `(void)` sin nada más.',
            this.lenguaje === 'c' ? '§6.7.7.4' : '[dcl.fct] ¶4',
            parametro,
          );
        }
        if (tipo !== null && esDeMiembro(tipo)) {
          this.error(
            'Un parámetro de tipo función se convierte en puntero, y no hay punteros a una función con `const` o `&` detrás: es de una clase.',
            '[dcl.fct] ¶10',
            parametro,
          );
        }
        if (parametro.esObjeto) this.parametroDeObjeto(parametro, posicion, funcion, contexto);
      });
    }
    const retornoFinal = funcion.retornoFinal === null ? null : this.idDeTipo(funcion.retornoFinal, contexto);
    this.ambitos.pop();
    return {
      clase: 'funcion',
      parametros: soloVoid ? [] : leidos,
      variadica: funcion.variadica,
      cv: unirCv(funcion.calificadores, SIN_CV),
      referencia: funcion.referencia,
      noLanza: funcion.noexcept === null ? false : funcion.noexcept.noLanza,
      noexcept: funcion.noexcept?.escrito ?? '',
      retornoFinal,
      nodo: funcion.id,
    };
  }

  private parametroDeObjeto(
    parametro: Parametro,
    posicion: number,
    funcion: DeclaradorFuncion,
    { enClase }: Contexto,
  ): void {
    if (enClase === null || posicion > 0) {
      this.error(
        'El parámetro con `this` es el objeto sobre el que se llama: solo puede ser el primero de una función miembro.',
        '[dcl.fct] ¶6',
        parametro,
      );
    } else if (funcion.calificadores.length > 0 || funcion.referencia !== null) {
      this.error(
        'Con un parámetro `this`, lo que se diga del objeto se dice en su tipo: detrás de los paréntesis no cabe `const` ni `&`.',
        '[dcl.fct] ¶6',
        this.sitioDe(funcion),
      );
    }
  }

  private parametro(parametro: Parametro, contexto: Contexto): ParametroLeido {
    const base = this.base(parametro.especificadores, contexto);
    const lectura = this.lectura(parametro.declarador, base, parametro.id, contexto, true);
    const nombre = nombreDe(parametro.declarador);
    for (const uno of parametro.especificadores) {
      if (uno.clase !== 'almacenamiento' && uno.clase !== 'suelto') continue;
      if (this.lenguaje === 'c' && uno.palabra === 'register') continue;
      this.error(
        `\`${uno.palabra}\` no va en un parámetro: es una variable de la función, que nace en cada llamada.`,
        this.lenguaje === 'c' ? '§6.7.7.4 ¶2' : '[dcl.stc] ¶4',
        uno,
      );
    }
    if (nombre !== null) {
      const tipo = lectura.tipo === null ? null : tipoDentro(lectura.tipo);
      this.ambitos.at(-1)?.set(nombre.nombre, { clase: 'valor', tipo, valor: null, constante: false });
    }
    if (lectura.tipo?.clase === 'marcador' && lectura.tipo.forma === 'decltype(auto)') {
      this.error(
        'Un parámetro no puede ser `decltype(auto)`: al declararlo no hay expresión que mirar.',
        '[dcl.spec.auto.general] ¶6',
        parametro,
      );
    }
    return {
      nodo: parametro.id,
      nombre: nombre?.nombre ?? null,
      paquete: esPaquete(parametro.declarador),
      esObjeto: parametro.esObjeto,
      lectura,
    };
  }

  private aplicar(capa: Capa, tipo: Tipo | null): Construido {
    if (capa.clase === 'funcion') return this.aplicarFuncion(capa, tipo);
    // Solo un constructor llega sin tipo, y su única capa es la de función.
    const de = this.alDia(tipo ?? fundamental('void'));
    switch (capa.clase) {
      case 'puntero':
        return punteroA(de, capa.cv, this.lenguaje);
      case 'referencia':
        return referenciaA(de, capa.valor, this.lenguaje);
      case 'miembro':
        return miembroDe(capa.de, de, capa.cv, this.lenguaje);
      case 'array':
        return arrayDe(de, capa.limite, this.lenguaje);
    }
  }

  /** El tipo que se guardó cuando la clase solo estaba anunciada, si desde entonces se ha definido. */
  private alDia(tipo: Tipo): Tipo {
    const definida = tipo.clase === 'nombrado' && !tipo.completo && this.completas.has(identidadDe(tipo));
    return definida ? { ...tipo, completo: true } : tipo;
  }

  private aplicarFuncion(capa: CapaFuncion, tipo: Tipo | null): Construido {
    let devuelve = tipo;
    if (capa.retornoFinal !== null) {
      if (
        tipo?.clase !== 'marcador' ||
        tipo.forma !== 'auto' ||
        tipo.cv.length > 0 ||
        tipo.concepto !== null
      ) {
        return {
          ok: false,
          prohibicion: {
            mensaje:
              'Con retorno final (`->`), delante del nombre va `auto` y nada más: el tipo está detrás de la flecha.',
            regla: '[dcl.fct] ¶2',
          },
        };
      }
      devuelve = capa.retornoFinal.tipo;
      if (devuelve === null) return { ok: true, tipo: fundamental('void') };
    }
    const parametros: ParametroDeTipo[] = [];
    for (const { lectura, paquete } of capa.parametros) {
      if (lectura.tipo === null) continue;
      const [primera] = lectura.capas;
      parametros.push(
        ajustarParametro(lectura.tipo, paquete, primera?.clase === 'array' ? primera.cv : SIN_CV),
      );
    }
    return funcionQue(
      {
        parametros,
        variadica: capa.variadica,
        cv: capa.cv,
        referencia: capa.referencia,
        noLanza: capa.noLanza,
        noexcept: capa.noexcept,
        retornoFinal: capa.retornoFinal !== null,
        devuelve,
      },
      this.lenguaje,
    );
  }

  // ─── El tamaño de un array ──────────────────────────────────────────────────────────────────

  private limite(expresion: Expresion | null): Limite {
    if (expresion === null) return null;
    const escrito = this.analisis.texto.slice(expresion.desde, expresion.hasta);
    if (this.noEsEntero(expresion)) {
      this.error(
        `Un array tiene un número entero de elementos, y ${citarCodigo(escrito)} no es un entero.`,
        this.lenguaje === 'c' ? '§6.7.7.3 ¶1' : '[dcl.array] ¶1',
        expresion,
      );
      return escrito;
    }
    const abierta = this.quedaAbierta(expresion);
    const valor = abierta ? null : this.evaluar(expresion);
    if (valor !== null) return valor;
    if (this.lenguaje === 'c' && this.seSabeAlEjecutar(expresion)) return { variable: escrito };
    if (this.lenguaje === 'cpp' && !abierta) {
      this.error(
        `El tamaño de un array se fija al compilar, y ${citarCodigo(escrito)} no es una constante que se conozca aquí.`,
        '[dcl.array] ¶1',
        expresion,
      );
    }
    return escrito;
  }

  private noEsEntero(expresion: Expresion): boolean {
    if (expresion.clase === 'parentesis') return this.noEsEntero(expresion.dentro);
    if (expresion.clase === 'literal') return ['real', 'cadena', 'nulo'].includes(expresion.forma);
    const tipo = this.tipoDe(expresion);
    if (tipo === null) return false;
    return tipo.clase === 'puntero' || (tipo.clase === 'fundamental' && /float|double/u.test(tipo.nombre));
  }

  /**
   * En C, ¿usa el tamaño algo que no se sabe hasta ejecutar el programa? Una variable lo es aunque sea `const`
   * (§6.6 ¶7 y ¶8). De un nombre que nadie ha declarado, que puede ser una macro, no se dice nada.
   */
  private seSabeAlEjecutar(expresion: Expresion): boolean {
    switch (expresion.clase) {
      case 'nombre': {
        const conocido = this.buscar(expresion.nombre);
        return conocido?.clase === 'valor' && !conocido.constante;
      }
      case 'llamada':
      case 'sufija':
      case 'indice':
      case 'acceso':
        return true;
      case 'parentesis':
        return this.seSabeAlEjecutar(expresion.dentro);
      case 'molde':
        return this.seSabeAlEjecutar(expresion.operando);
      case 'unaria':
        return !expresion.operador.includes('of') && this.seSabeAlEjecutar(expresion.operando);
      case 'binaria':
        return this.seSabeAlEjecutar(expresion.izquierda) || this.seSabeAlEjecutar(expresion.derecha);
      case 'condicional':
        return [expresion.condicion, expresion.siEs, expresion.siNo].some((una) =>
          this.seSabeAlEjecutar(una),
        );
      case 'literal':
      case 'llaves':
      case 'designada':
      case 'de-tipo':
      case 'construccion':
      case 'requiere':
      case 'opaca':
        return false;
    }
  }

  /** La variable `const` por la que un tamaño que en C++ sería constante en C no lo es. */
  private constanteQueNoBasta(expresion: Expresion): string | null {
    if (this.lenguaje === 'cpp') return null;
    if (expresion.clase === 'parentesis') return this.constanteQueNoBasta(expresion.dentro);
    if (expresion.clase === 'binaria')
      return this.constanteQueNoBasta(expresion.izquierda) ?? this.constanteQueNoBasta(expresion.derecha);
    if (expresion.clase !== 'nombre') return null;
    const conocido = this.buscar(expresion.nombre);
    if (conocido?.clase !== 'valor' || conocido.constante || conocido.tipo === null) return null;
    return cvDe(conocido.tipo).includes('const') ? expresion.nombre : null;
  }

  /** El tipo de una expresión de las que se siguen sin calcular nada: un nombre, uno de sus elementos o `*p`. */
  private tipoDe(expresion: Expresion): Tipo | null {
    if (expresion.clase === 'parentesis') return this.tipoDe(expresion.dentro);
    if (expresion.clase === 'nombre') {
      const conocido = this.buscar(expresion.nombre);
      if (conocido?.clase !== 'valor' || conocido.tipo === null) return null;
      return conocido.tipo.clase === 'referencia' ? conocido.tipo.a : conocido.tipo;
    }
    const llega =
      expresion.clase === 'indice'
        ? expresion.array
        : expresion.clase === 'unaria' && expresion.operador === '*'
          ? expresion.operando
          : null;
    const desde = llega === null ? null : this.tipoDe(llega);
    if (desde?.clase === 'array') return desde.de;
    return desde?.clase === 'puntero' ? desde.a : null;
  }

  /** Un tipo escrito dentro de una expresión. Sus errores no son de esta declaración. */
  private tipoEscrito(id: IdDeTipo): Tipo | null {
    const errores = this.errores.length;
    const declarados = this.declarados.length;
    const { tipo } = this.idDeTipo(id, FUERA);
    const vale = this.errores.length === errores;
    this.errores.length = errores;
    this.declarados.length = declarados;
    return vale ? tipo : null;
  }

  /** ¿Depende de un parámetro de plantilla, o es algo que aquí no se calcula pero podría ser constante? */
  private quedaAbierta(expresion: Expresion): boolean {
    switch (expresion.clase) {
      case 'nombre':
        return this.buscar(expresion.nombre)?.clase === 'abierto';
      case 'parentesis':
        return this.quedaAbierta(expresion.dentro);
      case 'unaria':
        if (expresion.operador === 'sizeof...') return true;
        return expresion.operador === 'sizeof'
          ? this.evaluar(expresion) === null
          : this.quedaAbierta(expresion.operando);
      case 'binaria':
        return this.quedaAbierta(expresion.izquierda) || this.quedaAbierta(expresion.derecha);
      case 'condicional':
        return [expresion.condicion, expresion.siEs, expresion.siNo].some((una) => this.quedaAbierta(una));
      case 'literal':
        return false;
      case 'de-tipo':
      case 'molde':
        return this.evaluar(expresion) === null;
      case 'sufija':
      case 'llamada':
      case 'indice':
      case 'acceso':
      case 'llaves':
      case 'designada':
      case 'construccion':
      case 'requiere':
      case 'opaca':
        return true;
    }
  }

  /** El valor de una expresión constante sencilla de enteros, o `null` si no se sabe. */
  evaluar(expresion: Expresion): number | null {
    switch (expresion.clase) {
      case 'literal':
        return valorDeLiteral(expresion.texto, expresion.forma);
      case 'parentesis':
        return this.evaluar(expresion.dentro);
      case 'nombre': {
        const conocido = this.buscar(expresion.nombre);
        return conocido?.clase === 'valor' ? conocido.valor : null;
      }
      case 'unaria': {
        if (expresion.operador === 'sizeof') {
          const tipo = this.tipoDe(expresion.operando);
          return tipo === null ? null : bytesDe(tipo);
        }
        const valor = this.evaluar(expresion.operando);
        if (valor === null) return null;
        if (expresion.operador === '-') return -valor;
        if (expresion.operador === '!') return valor === 0 ? 1 : 0;
        return expresion.operador === '+' ? valor : null;
      }
      case 'condicional': {
        const condicion = this.evaluar(expresion.condicion);
        if (condicion === null) return null;
        return this.evaluar(condicion === 0 ? expresion.siNo : expresion.siEs);
      }
      case 'binaria': {
        const izquierda = this.evaluar(expresion.izquierda);
        const derecha = this.evaluar(expresion.derecha);
        return izquierda === null || derecha === null ? null : operar(expresion.operador, izquierda, derecha);
      }
      case 'sufija':
      case 'llamada':
      case 'indice':
      case 'acceso':
      case 'llaves':
      case 'designada':
      case 'construccion':
      case 'requiere':
      case 'opaca':
        return null;
      case 'de-tipo': {
        const tipo = this.tipoEscrito(expresion.tipo);
        if (tipo === null) return null;
        if (expresion.operador === 'sizeof') return bytesDe(tipo);
        // En x86-64, `alignof` da lo mismo que `sizeof` en todo lo que no es un array ni una clase.
        const conAlineacion = ['alignof', '_Alignof'].includes(expresion.operador) && tipo.clase !== 'array';
        return conAlineacion ? bytesDe(tipo) : null;
      }
      case 'molde': {
        const valor = this.evaluar(expresion.operando);
        const tipo = this.tipoEscrito(expresion.tipo);
        // A otro entero de cuatro bytes o más, un número que cabe en un `int` llega igual.
        const cabeEnEl =
          tipo?.clase === 'fundamental' && !/float|double/u.test(tipo.nombre) && (bytesDe(tipo) ?? 0) >= 4;
        return valor !== null && cabe(valor) && cabeEnEl ? valor : null;
      }
    }
  }
}

/** Dentro de la función, un parámetro array ya es un puntero. */
const tipoDentro = (tipo: Tipo): Tipo => {
  const { tipo: ajustado, cvPropio } = ajustarParametro(tipo);
  return calificar(ajustado, cvPropio);
};

const esVoidSinCv = (tipo: Tipo | null): boolean => tipo !== null && esVoid(tipo) && cvDe(tipo).length === 0;

/** Con estos operadores solo se responde por números que caben en un `int` y no son negativos. */
const cabe = (valor: number): boolean => valor >= 0 && valor < 2 ** 31;

function operarBits(operador: string, izquierda: number, derecha: number): number | null {
  if (!cabe(izquierda) || !cabe(derecha)) return null;
  switch (operador) {
    case '&':
      return izquierda & derecha;
    case '|':
      return izquierda | derecha;
    case '^':
      return izquierda ^ derecha;
    case '>>':
      return derecha < 32 ? izquierda >> derecha : null;
    case '<<': {
      const corrido = izquierda * 2 ** derecha;
      return cabe(corrido) ? corrido : null;
    }
    default:
      return null;
  }
}

function operar(operador: string, izquierda: number, derecha: number): number | null {
  switch (operador) {
    case '+':
      return izquierda + derecha;
    case '-':
      return izquierda - derecha;
    case '*':
      return izquierda * derecha;
    case '/':
      return derecha === 0 ? null : Math.trunc(izquierda / derecha);
    case '%':
      return derecha === 0 ? null : izquierda % derecha;
    case '<':
      return Number(izquierda < derecha);
    case '>':
      return Number(izquierda > derecha);
    case '<=':
      return Number(izquierda <= derecha);
    case '>=':
      return Number(izquierda >= derecha);
    case '==':
      return Number(izquierda === derecha);
    case '!=':
      return Number(izquierda !== derecha);
    case '&&':
      return Number(izquierda !== 0 && derecha !== 0);
    case '||':
      return Number(izquierda !== 0 || derecha !== 0);
    default:
      return operarBits(operador, izquierda, derecha);
  }
}

/**
 * El valor de un literal: `true` y `false`, un carácter ASCII sin escapes, o un entero decimal, hexadecimal,
 * binario u octal, con separadores y sufijos. `null` si es otra cosa.
 */
export function valorDeLiteral(texto: string, forma: string): number | null {
  if (forma === 'booleano') return Number(texto === 'true');
  if (forma === 'caracter')
    return /^(?:u8|u|U|L)?'([ -&(-[\]-~])'$/u.exec(texto)?.[1]?.codePointAt(0) ?? null;
  if (forma !== 'entero') return null;
  const cifras = texto.replace(/'/gu, '').replace(/(?:[uUlLzZ]|wb|WB)+$/u, '');
  if (/^0[xXbB]/u.test(cifras)) return Number(cifras);
  return /^0\d/u.test(cifras) ? Number.parseInt(cifras, 8) : Number(cifras);
}

/** Si en el tipo queda un `auto` por deducir, cuál. No mira dentro de las funciones. */
export function marcadorDe(tipo: Tipo): 'auto' | 'decltype(auto)' | null {
  switch (tipo.clase) {
    case 'marcador':
      return tipo.forma;
    case 'puntero':
    case 'referencia':
    case 'miembro':
      return marcadorDe(tipo.a);
    case 'array':
      return marcadorDe(tipo.de);
    case 'funcion':
      return tipo.devuelve === null ? null : marcadorDe(tipo.devuelve);
    case 'fundamental':
    case 'nombrado':
    case 'parametro':
    case 'expresion':
      return null;
  }
}

/** La clase de un dato, aunque sea un array de ella. */
function claseDe(tipo: Tipo): string | null {
  if (tipo.clase === 'array') return claseDe(tipo.de);
  return tipo.clase === 'nombrado' ? identidadDe(tipo) : null;
}

/** ¿Es un constructor que recibe una referencia a rvalue de una clase? Solo se le pregunta a los constructores. */
function esDeMovimiento(tipo: Tipo | null): boolean {
  const [primero] = tipo?.clase === 'funcion' ? tipo.parametros : [];
  return (
    primero?.tipo.clase === 'referencia' &&
    primero.tipo.valor === 'rvalue' &&
    primero.tipo.a.clase === 'nombrado'
  );
}

const declaraClase = (sentencia: Sentencia): boolean =>
  sentencia.clase === 'declaracion' &&
  sentencia.especificadores.some((uno) => uno.clase === 'nombre' && uno.miembros !== null);

/** Ni un constructor sin parámetros escrito a mano, ni un valor por omisión en cada dato ([dcl.init.general] ¶8). */
function dejaDatosSinValor(miembros: readonly Sentencia[], declarados: readonly Declarado[]): boolean {
  const completos = miembros.flatMap((uno) => (uno.clase === 'declaracion' ? uno.declaradores : []));
  const suyo = ({ nodo }: Declarado) => completos.find(({ id }) => id === nodo);
  const conConstructor = declarados.some(
    (uno) =>
      uno.que === 'constructor' &&
      uno.lectura.tipo?.clase === 'funcion' &&
      uno.lectura.tipo.parametros.length === 0 &&
      suyo(uno)?.definicion?.forma !== 'default',
  );
  const sinValor = declarados.some(
    (uno) => uno.que === 'miembro' && !uno.sueltas.includes('static') && suyo(uno)?.inicializador === null,
  );
  return !conConstructor && sinValor;
}

/** ¿Se decide al ejecutar el tamaño del array entero, por él o por sus elementos (§6.7.7.3 ¶4)? */
const suTamanoVaria = (tipo: Tipo): boolean =>
  tipo.clase === 'array' && (seDecideAlEjecutar(tipo.limite) || suTamanoVaria(tipo.de));

/** El tamaño que se decide al ejecutar, si el tipo lleva alguno. Los de los parámetros no cuentan. */
function tamanoVariable(tipo: Tipo): string | null {
  switch (tipo.clase) {
    case 'array':
      return seDecideAlEjecutar(tipo.limite) ? tipo.limite.variable : tamanoVariable(tipo.de);
    case 'puntero':
    case 'referencia':
    case 'miembro':
      return tamanoVariable(tipo.a);
    case 'funcion':
      return tipo.devuelve === null ? null : tamanoVariable(tipo.devuelve);
    case 'fundamental':
    case 'nombrado':
    case 'parametro':
    case 'marcador':
    case 'expresion':
      return null;
  }
}

/** Cuántos bits de valor y de signo tiene un entero en x86-64, o `null` si no se sabe. Un `bool` tiene uno. */
function anchoDe(nombre: string): number | null {
  if (nombre === 'bool') return 1;
  const conBits = /_BitInt\((\d+)\)/u.exec(nombre)?.[1];
  if (conBits !== undefined) return Number(conBits);
  const bytes = bytesDe(fundamental(nombre));
  return bytes === null ? null : bytes * 8;
}

/** Lo que declara un texto ya analizado. Nunca lanza: lo que la norma prohíbe va a `errores`. */
export function entender(analisis: Analisis): Significado {
  const lector = new Lector(analisis);
  for (const sentencia of analisis.sentencias) lector.sentencia(sentencia, FUERA);
  const deSintaxis = analisis.errores.map((error) => ({ ...error, regla: null }));
  const errores = [...deSintaxis, ...lector.errores].sort((a, b) => a.desde - b.desde || a.hasta - b.hasta);
  const { declarados, tipos, enumeradores, guias, completas, candados, datos } = lector;
  return { declarados, tipos, enumeradores, guias, errores, completas, candados, datos };
}
