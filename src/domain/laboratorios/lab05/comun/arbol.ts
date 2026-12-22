/**
 * El árbol que construye el analizador: una declaración tal como la escribe la gramática.
 *
 * Sigue la forma de N4950 [dcl.decl.general] ¶5 y de N3220 §6.7.7: unos especificadores que dan el tipo
 * base y, para cada nombre, un declarador que le añade capas. Un declarador se escribe de fuera hacia
 * dentro, como en la norma: en `int *a[3]` el `*` envuelve a `a[3]`, y `a[3]` envuelve al nombre. Por eso
 * el tipo se lee al revés, del nombre hacia fuera ([dcl.meaning.general] ¶5 a ¶8).
 *
 * Todo son datos planos. Cada nodo tiene un nombre estable, `nodo-N`, numerado en el orden en que el
 * analizador lo empieza: el mismo texto da siempre los mismos nombres. Cada nodo sabe qué tramo del texto
 * ocupa y qué símbolos son suyos y no de sus hijos, para que señalar un símbolo encienda su nodo.
 */

/** «nodo-7». */
export type IdNodo = string;

export type Calificador = 'const' | 'volatile' | 'restrict' | '_Atomic';
export type ClaveDeClase = 'struct' | 'class' | 'union' | 'enum';
export type ValorDeReferencia = 'lvalue' | 'rvalue';

/** Lo que tienen todos los nodos. */
export interface NodoBase {
  readonly id: IdNodo;
  /** Tramo del texto que ocupa, hijos incluidos. Un hueco ocupa cero caracteres. */
  readonly desde: number;
  readonly hasta: number;
  /** Posiciones, en la lista de símbolos, de los que son suyos y no de ningún hijo. */
  readonly simbolos: readonly number[];
}

// ─── Expresiones ────────────────────────────────────────────────────────────────────────────────

interface BaseDeExpresion extends NodoBase {
  readonly regla: 'expresion';
}

export interface Literal extends BaseDeExpresion {
  readonly clase: 'literal';
  readonly texto: string;
  readonly forma: 'entero' | 'real' | 'caracter' | 'cadena' | 'booleano' | 'nulo';
}

export interface NombreEnExpresion extends BaseDeExpresion {
  readonly clase: 'nombre';
  readonly nombre: string;
}

export interface Unaria extends BaseDeExpresion {
  readonly clase: 'unaria';
  readonly operador: string;
  readonly operando: Expresion;
}

export interface Sufija extends BaseDeExpresion {
  readonly clase: 'sufija';
  readonly operador: string;
  readonly operando: Expresion;
}

export interface Binaria extends BaseDeExpresion {
  readonly clase: 'binaria';
  readonly operador: string;
  readonly izquierda: Expresion;
  readonly derecha: Expresion;
}

export interface Condicional extends BaseDeExpresion {
  readonly clase: 'condicional';
  readonly condicion: Expresion;
  readonly siEs: Expresion;
  readonly siNo: Expresion;
}

export interface Llamada extends BaseDeExpresion {
  readonly clase: 'llamada';
  readonly funcion: Expresion;
  readonly argumentos: readonly Expresion[];
}

export interface Indice extends BaseDeExpresion {
  readonly clase: 'indice';
  readonly array: Expresion;
  readonly indice: Expresion;
}

export interface AccesoAMiembro extends BaseDeExpresion {
  readonly clase: 'acceso';
  readonly operador: string;
  readonly objeto: Expresion;
  readonly miembro: string;
}

export interface ExpresionEntreParentesis extends BaseDeExpresion {
  readonly clase: 'parentesis';
  readonly dentro: Expresion;
}

/** `{1, 2}`: una lista entre llaves, como inicializador. */
export interface Llaves extends BaseDeExpresion {
  readonly clase: 'llaves';
  readonly elementos: readonly Expresion[];
}

/** `[2] = 5` o `.x = 1` dentro de unas llaves: a qué elemento o a qué miembro va un valor. `[1][2] = 5` lleva otro dentro. */
export interface Designada extends BaseDeExpresion {
  readonly clase: 'designada';
  /** El de los corchetes; `null` si lo que se nombra es un miembro. */
  readonly indice: Expresion | null;
  readonly miembro: string | null;
  readonly valor: Expresion;
}

/** `sizeof(int)`, `alignof(T)`: un operador que recibe un tipo y no una expresión. */
export interface OperadorDeTipo extends BaseDeExpresion {
  readonly clase: 'de-tipo';
  readonly operador: string;
  readonly tipo: IdDeTipo;
}

/** `int(3)`, `S{1, 2}`: un valor de un tipo, construido a partir de sus argumentos. */
export interface Construccion extends BaseDeExpresion {
  readonly clase: 'construccion';
  readonly tipo: IdDeTipo;
  readonly argumentos: readonly Expresion[];
  readonly llaves: boolean;
}

/** `(int)x`, `static_cast<int>(x)`: un molde que convierte un valor a otro tipo. */
export interface Molde extends BaseDeExpresion {
  readonly clase: 'molde';
  /** «(tipo)» para el molde de C, o la palabra: «static_cast». */
  readonly operador: string;
  readonly tipo: IdDeTipo;
  readonly operando: Expresion;
}

/** Una de las cosas que pide un `requires`. */
export interface Requisito extends NodoBase {
  readonly regla: 'requisito';
  /**
   * `a + b;` pide que eso compile; `typename T::tipo;`, que ese tipo exista; `{ a + b } -> C;`, además, que lo
   * que da cumpla `C`; y `requires C<T>;`, que se cumpla otra condición.
   */
  readonly forma: 'simple' | 'tipo' | 'compuesto' | 'anidado';
  readonly expresion: Expresion | null;
  readonly tipo: IdDeTipo | null;
  /** `{ … } noexcept`: además, no puede lanzar nada. */
  readonly noLanza: boolean;
  /** El concepto de detrás de `->`: «std::same_as<T>». */
  readonly concepto: string | null;
}

/** `requires (T a, T b) { a + b; }`: vale `true` si todo lo que pide compila ([expr.prim.req]). */
export interface Requiere extends BaseDeExpresion {
  readonly clase: 'requiere';
  readonly parametros: readonly Parametro[];
  readonly requisitos: readonly Requisito[];
}

/** Algo que el analizador reconoce pero no desmonta, como una lambda. */
export interface Opaca extends BaseDeExpresion {
  readonly clase: 'opaca';
  readonly texto: string;
}

export type Expresion =
  | Literal
  | NombreEnExpresion
  | Unaria
  | Sufija
  | Binaria
  | Condicional
  | Llamada
  | Indice
  | AccesoAMiembro
  | ExpresionEntreParentesis
  | Llaves
  | Designada
  | OperadorDeTipo
  | Construccion
  | Molde
  | Requiere
  | Opaca;

// ─── Especificadores ────────────────────────────────────────────────────────────────────────────

interface BaseDeEspecificador extends NodoBase {
  readonly regla: 'especificador';
}

/** `void`, `char`, `int`, `unsigned`, `long`…: cada palabra es un nodo, para poder señalarla. */
export interface EspecificadorDeTipo extends BaseDeEspecificador {
  readonly clase: 'tipo';
  readonly palabra: string;
}

export interface EspecificadorCalificador extends BaseDeEspecificador {
  readonly clase: 'calificador';
  readonly palabra: Calificador;
}

/** `static`, `extern`, `thread_local`, `mutable`, `register`: dicen cuánto vive y desde dónde se ve. */
export interface EspecificadorDeAlmacenamiento extends BaseDeEspecificador {
  readonly clase: 'almacenamiento';
  readonly palabra: string;
}

/** `typedef`, `inline`, `virtual`, `explicit`, `constexpr`, `consteval`, `constinit`, `friend`. */
export interface EspecificadorSuelto extends BaseDeEspecificador {
  readonly clase: 'suelto';
  readonly palabra: string;
}

/** Un tipo con nombre: `S`, `std::string`, `struct S`, `std::vector<int>`, `typename T::type`. */
export interface EspecificadorNombrado extends BaseDeEspecificador {
  readonly clase: 'nombre';
  /** Como se escribe, sin la palabra `struct` ni `typename`: «std::vector<int>». */
  readonly nombre: string;
  readonly clave: ClaveDeClase | null;
  /** Con `typename`: un nombre que depende de un parámetro de plantilla. */
  readonly dependiente: boolean;
  /** Las clases de las que hereda, como se escriben: `Base`, `std::vector<int>`. */
  readonly bases: readonly string[];
  /** Si es la definición de una clase, sus miembros. */
  readonly miembros: readonly Sentencia[] | null;
  /** Si es la definición de un `enum`, sus valores con nombre. */
  readonly enumeradores: readonly Enumerador[] | null;
  /** `enum class`: sus valores solo se ven con el nombre del tipo delante, `Color::rojo`. */
  readonly conAmbito: boolean;
}

/** Uno de los nombres de un `enum`: `rojo`, `verde = 4`. */
export interface Enumerador extends NodoBase {
  readonly regla: 'enumerador';
  readonly nombre: string;
  readonly valor: Expresion | null;
}

/** `auto` o `decltype(auto)`: un tipo que se deduce. `std::integral auto` lleva su concepto. */
export interface EspecificadorMarcador extends BaseDeEspecificador {
  readonly clase: 'marcador';
  readonly forma: 'auto' | 'decltype(auto)';
  readonly concepto: string | null;
}

/** `decltype(x)`, `typeof(x)`, `typeof(int *)` o `_Atomic(int)`: un tipo a partir de lo que hay entre paréntesis. */
export interface EspecificadorDecltype extends BaseDeEspecificador {
  readonly clase: 'decltype';
  readonly palabra: string;
  readonly expresion: Expresion | null;
  readonly tipo: IdDeTipo | null;
}

/** `[[nodiscard]]`: un atributo, que no cambia el tipo. */
export interface EspecificadorAtributo extends BaseDeEspecificador {
  readonly clase: 'atributo';
  readonly texto: string;
}

export type Especificador =
  | EspecificadorDeTipo
  | EspecificadorCalificador
  | EspecificadorDeAlmacenamiento
  | EspecificadorSuelto
  | EspecificadorNombrado
  | EspecificadorMarcador
  | EspecificadorDecltype
  | EspecificadorAtributo;

// ─── Declaradores ───────────────────────────────────────────────────────────────────────────────

interface BaseDeDeclarador extends NodoBase {
  readonly regla: 'declarador';
}

/** El nombre que se declara. Con `...` delante es un paquete: `args` en `Ts... args`. */
export interface DeclaradorNombre extends BaseDeDeclarador {
  readonly forma: 'nombre';
  readonly nombre: string;
  readonly paquete: boolean;
}

/** El sitio donde iría el nombre en un declarador abstracto: `int (*)[3]` tiene uno entre `*` y `)`. */
export interface DeclaradorHueco extends BaseDeDeclarador {
  readonly forma: 'hueco';
  readonly paquete: boolean;
}

export interface DeclaradorParentesis extends BaseDeDeclarador {
  readonly forma: 'parentesis';
  readonly dentro: Declarador;
}

export interface DeclaradorPuntero extends BaseDeDeclarador {
  readonly forma: 'puntero';
  readonly calificadores: readonly Calificador[];
  readonly dentro: Declarador;
}

export interface DeclaradorReferencia extends BaseDeDeclarador {
  readonly forma: 'referencia';
  readonly valor: ValorDeReferencia;
  readonly dentro: Declarador;
}

/** `S::*`: un puntero a un miembro de la clase `S`. */
export interface DeclaradorMiembro extends BaseDeDeclarador {
  readonly forma: 'miembro';
  readonly clase: string;
  readonly calificadores: readonly Calificador[];
  readonly dentro: Declarador;
}

export interface DeclaradorArray extends BaseDeDeclarador {
  readonly forma: 'array';
  readonly limite: Expresion | null;
  /** Solo en C, en un parámetro: `int a[static 10]`, `int a[const 5]`, `int a[*]`. */
  readonly calificadores: readonly Calificador[];
  readonly estatico: boolean;
  readonly variable: boolean;
  readonly dentro: Declarador;
}

/** `noexcept`, `noexcept(true)`, `noexcept(false)`, `noexcept(expresión)`. */
export interface Noexcept {
  readonly escrito: string;
  /** Si la función no lanza: sí, salvo con `noexcept(false)`; `null` si depende de algo que no se sabe. */
  readonly noLanza: boolean | null;
}

export interface DeclaradorFuncion extends BaseDeDeclarador {
  readonly forma: 'funcion';
  readonly parametros: readonly Parametro[];
  /** Termina en `...`: admite más argumentos, de cualquier tipo. */
  readonly variadica: boolean;
  /** `(void)`: no recibe nada. */
  readonly conVoid: boolean;
  readonly calificadores: readonly Calificador[];
  readonly referencia: ValorDeReferencia | null;
  readonly noexcept: Noexcept | null;
  readonly retornoFinal: IdDeTipo | null;
  readonly dentro: Declarador;
}

export type Declarador =
  | DeclaradorNombre
  | DeclaradorHueco
  | DeclaradorParentesis
  | DeclaradorPuntero
  | DeclaradorReferencia
  | DeclaradorMiembro
  | DeclaradorArray
  | DeclaradorFuncion;

/** Un parámetro de una función: unos especificadores y un declarador, con nombre o sin él. */
export interface Parametro extends NodoBase {
  readonly regla: 'parametro';
  /** `this` delante: el parámetro explícito de objeto de C++23 ([dcl.fct] ¶6). */
  readonly esObjeto: boolean;
  readonly especificadores: readonly Especificador[];
  readonly declarador: Declarador;
  readonly porDefecto: Expresion | null;
}

/** Un tipo sin nombre ([dcl.name]): `int (*)[3]`, en un `using`, un molde o un retorno final. */
export interface IdDeTipo extends NodoBase {
  readonly regla: 'id-de-tipo';
  readonly especificadores: readonly Especificador[];
  readonly declarador: Declarador;
}

// ─── Sentencias ─────────────────────────────────────────────────────────────────────────────────

export interface Inicializador extends NodoBase {
  readonly regla: 'inicializador';
  readonly forma: 'igual' | 'llaves' | 'parentesis';
  readonly valores: readonly Expresion[];
}

/** Lo que sigue a una función declarada: su cuerpo, que no se analiza, o `= default`, `= delete`, `= 0`. */
export interface Definicion extends NodoBase {
  readonly regla: 'definicion';
  readonly forma: 'cuerpo' | 'default' | 'delete' | 'pura';
}

/** Un declarador con lo que lo acompaña: su inicializador, su `requires` o la definición de la función. */
export interface DeclaradorCompleto extends NodoBase {
  readonly regla: 'declarador-completo';
  readonly declarador: Declarador;
  /** Cuántos bits ocupa, si es un campo de bits: el `3` de `int a : 3;`. */
  readonly bits: Expresion | null;
  readonly inicializador: Inicializador | null;
  readonly requisito: Expresion | null;
  readonly definicion: Definicion | null;
}

export interface ParametroDePlantilla extends NodoBase {
  readonly regla: 'parametro-de-plantilla';
  /** `class T`, `typename... Ts`, `std::integral T`; o un valor, como `int N`. */
  readonly forma: 'tipo' | 'valor';
  readonly nombre: string | null;
  readonly paquete: boolean;
  /** El concepto que lo restringe: «std::integral». */
  readonly concepto: string | null;
  readonly parametro: Parametro | null;
  /** El tipo que vale si nadie dice otro: `class T = int`. El de un valor está en su parámetro. */
  readonly porDefecto: IdDeTipo | null;
}

interface BaseDeSentencia extends NodoBase {
  readonly regla: 'sentencia';
}

export interface DeclaracionSimple extends BaseDeSentencia {
  readonly clase: 'declaracion';
  readonly especificadores: readonly Especificador[];
  readonly declaradores: readonly DeclaradorCompleto[];
}

/** `using Nombre = tipo;`. */
export interface DeclaracionDeAlias extends BaseDeSentencia {
  readonly clase: 'alias';
  readonly nombre: DeclaradorNombre;
  readonly tipo: IdDeTipo;
}

export interface DeclaracionDePlantilla extends BaseDeSentencia {
  readonly clase: 'plantilla';
  readonly parametros: readonly ParametroDePlantilla[];
  readonly requisito: Expresion | null;
  readonly declaracion: Sentencia;
}

/** `concept Entero = std::integral<T>;`, siempre dentro de una plantilla. */
export interface DeclaracionDeConcepto extends BaseDeSentencia {
  readonly clase: 'concepto';
  readonly nombre: DeclaradorNombre;
  readonly restriccion: Expresion;
}

/** `Caja(T*) -> Caja<T>;`: qué argumentos se deducen para una plantilla de clase ([temp.deduct.guide]). */
export interface GuiaDeDeduccion extends BaseDeSentencia {
  readonly clase: 'guia';
  /** La plantilla de clase: «Caja». */
  readonly plantilla: string;
  readonly explicita: boolean;
  /** Los parámetros y, como retorno final, el tipo que se obtiene. */
  readonly declarador: DeclaradorFuncion;
}

/** Una expresión suelta terminada en `;`: `T * x;` cuando `T` es una variable. */
export interface SentenciaDeExpresion extends BaseDeSentencia {
  readonly clase: 'expresion';
  readonly expresion: Expresion;
}

/** `public:`, `private:`, `protected:` dentro de una clase. */
export interface EtiquetaDeAcceso extends BaseDeSentencia {
  readonly clase: 'etiqueta';
  readonly palabra: string;
}

export type Sentencia =
  | DeclaracionSimple
  | DeclaracionDeAlias
  | DeclaracionDePlantilla
  | DeclaracionDeConcepto
  | GuiaDeDeduccion
  | SentenciaDeExpresion
  | EtiquetaDeAcceso;

export type Nodo =
  | Expresion
  | Especificador
  | Enumerador
  | Declarador
  | Parametro
  | IdDeTipo
  | Inicializador
  | Definicion
  | DeclaradorCompleto
  | ParametroDePlantilla
  | Requisito
  | Sentencia;

const esNodo = (dato: unknown): dato is Nodo =>
  typeof dato === 'object' && dato !== null && 'regla' in dato && 'id' in dato;

/** Los nodos que contiene directamente un nodo, en el orden en que se leen en el texto. */
export function hijosDe(nodo: Nodo): readonly Nodo[] {
  const hijos: Nodo[] = [];
  for (const valor of Object.values(nodo)) {
    if (esNodo(valor)) hijos.push(valor);
    else if (Array.isArray(valor)) hijos.push(...valor.filter(esNodo));
  }
  return hijos.sort((uno, otro) => uno.desde - otro.desde || uno.hasta - otro.hasta);
}
