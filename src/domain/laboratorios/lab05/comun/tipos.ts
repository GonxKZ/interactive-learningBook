/**
 * Los tipos que construye una declaración, ya sin alias y con las reglas de la norma aplicadas.
 *
 * Un tipo es una cadena de capas que acaba en un tipo base. La capa de fuera es la que está más cerca del
 * nombre: en `int *a[3]`, `a` es un array de 3, de punteros, a `int`. Aquí se añade una capa a un tipo y,
 * si la norma no la deja, se dice por qué y en qué párrafo está escrito.
 *
 * Los alias no se guardan: `using RI = int&;` y después `RI&&` es directamente `int &`, con el colapso
 * de referencias ya hecho. Lo que sí se guarda, porque sirve para escribir la declaración tal como la
 * cuenta un compilador, es el `const` de encima de cada parámetro, que no entra en el tipo de la función.
 */
import type { Calificador, ClaveDeClase, IdNodo, ValorDeReferencia } from './arbol.ts';
import type { Lenguaje } from './lexico.ts';

/** Calificadores de una capa, siempre en el mismo orden y sin repetir. */
export type Cv = readonly Calificador[];

const ORDEN: Cv = ['const', 'volatile', 'restrict', '_Atomic'];

export const SIN_CV: Cv = [];

export const unirCv = (unos: Cv, otros: Cv): Cv =>
  ORDEN.filter((cual) => unos.includes(cual) || otros.includes(cual));

export interface Fundamental {
  readonly clase: 'fundamental';
  /** Como lo escribe Clang: «unsigned int», «long». */
  readonly nombre: string;
  readonly cv: Cv;
}

/** Una clase, un `enum` o un nombre que depende de una plantilla. */
export interface Nombrado {
  readonly clase: 'nombrado';
  readonly nombre: string;
  readonly clave: ClaveDeClase | null;
  /** Falso si solo se ha anunciado, como en `struct S;`: no se sabe cuánto ocupa. */
  readonly completo: boolean;
  readonly cv: Cv;
  /** `enum class`: no se convierte solo en un número. */
  readonly conAmbito?: true;
  /** Si no tiene nombre, el nodo que la define: dos estructuras sin nombre son dos tipos. */
  readonly definidaEn?: IdNodo;
}

/** Con qué se distingue una clase de las demás: su nombre o, si no lo tiene, el sitio en el que se define. */
export const identidadDe = ({ nombre, definidaEn }: Nombrado): string => definidaEn ?? nombre;

/** Un parámetro de plantilla: `T`. */
export interface TipoParametro {
  readonly clase: 'parametro';
  readonly nombre: string;
  /** Es de una plantilla de clase: al llamar a un método ya se sabe cuál es, y `T&&` no reenvía nada. */
  readonly deClase: boolean;
  readonly cv: Cv;
}

/** `auto` o `decltype(auto)`: el compilador pone el tipo. */
export interface Marcador {
  readonly clase: 'marcador';
  readonly forma: 'auto' | 'decltype(auto)';
  readonly concepto: string | null;
  readonly cv: Cv;
}

/** `decltype(e)` de una expresión que aquí no se calcula. */
export interface PorExpresion {
  readonly clase: 'expresion';
  readonly texto: string;
  /** La expresión de dentro, para quien sí sepa calcularla. */
  readonly de?: IdNodo;
  readonly cv: Cv;
}

export interface Puntero {
  readonly clase: 'puntero';
  readonly a: Tipo;
  readonly cv: Cv;
}

export interface Referencia {
  readonly clase: 'referencia';
  readonly valor: ValorDeReferencia;
  readonly a: Tipo;
}

export interface PunteroAMiembro {
  readonly clase: 'miembro';
  readonly de: string;
  readonly a: Tipo;
  readonly cv: Cv;
}

/** El tamaño de un array de C que se decide al ejecutar: lo que hay entre los corchetes, o `*` si no se dice. */
export interface LimiteVariable {
  readonly variable: string;
}

/** El número de elementos; un texto si no se puede calcular (`N` en una plantilla), o `null` si no está. */
export type Limite = number | string | LimiteVariable | null;

export const seDecideAlEjecutar = (limite: Limite): limite is LimiteVariable =>
  typeof limite === 'object' && limite !== null;

/** Lo que va entre los corchetes. */
export const escribirLimite = (limite: Limite): string =>
  seDecideAlEjecutar(limite) ? limite.variable : String(limite ?? '');

export interface TipoArray {
  readonly clase: 'array';
  readonly limite: Limite;
  readonly de: Tipo;
}

export interface ParametroDeTipo {
  /** Ya ajustado: sin arrays, sin funciones y sin `const` encima. */
  readonly tipo: Tipo;
  /** Lo que llevaba encima y no entra en el tipo de la función. */
  readonly cvPropio: Cv;
  readonly paquete: boolean;
}

export interface TipoFuncion {
  readonly clase: 'funcion';
  readonly parametros: readonly ParametroDeTipo[];
  readonly variadica: boolean;
  readonly cv: Cv;
  readonly referencia: ValorDeReferencia | null;
  /** `null` si depende de algo que no se sabe todavía. */
  readonly noLanza: boolean | null;
  /** El `noexcept` tal como se escribió, o vacío. */
  readonly noexcept: string;
  /** Escrita con retorno final: `auto f() -> int`. No cambia el tipo. */
  readonly retornoFinal: boolean;
  /** `null` en un constructor o un destructor, que no devuelven nada ni lo dicen. */
  readonly devuelve: Tipo | null;
}

export type Tipo =
  | Fundamental
  | Nombrado
  | TipoParametro
  | Marcador
  | PorExpresion
  | Puntero
  | Referencia
  | PunteroAMiembro
  | TipoArray
  | TipoFuncion;

export const fundamental = (nombre: string, cv: Cv = SIN_CV): Fundamental => ({
  clase: 'fundamental',
  nombre,
  cv,
});

export const esVoid = (tipo: Tipo): boolean => tipo.clase === 'fundamental' && tipo.nombre === 'void';

/** Los calificadores de la capa de fuera. Los de un array son los de sus elementos ([basic.type.qualifier] ¶3). */
export function cvDe(tipo: Tipo): Cv {
  if (tipo.clase === 'array') return cvDe(tipo.de);
  if (tipo.clase === 'referencia' || tipo.clase === 'funcion') return SIN_CV;
  return tipo.cv;
}

/**
 * Pone calificadores encima de un tipo. En un array van a sus elementos ([dcl.array] ¶5); en una
 * referencia o en una función, a las que solo se puede llegar por un alias, no hacen nada ([dcl.ref] ¶1,
 * [dcl.fct] ¶11).
 */
export function calificar(tipo: Tipo, cv: Cv): Tipo {
  if (cv.length === 0) return tipo;
  if (tipo.clase === 'referencia' || tipo.clase === 'funcion') return tipo;
  if (tipo.clase === 'array') return { ...tipo, de: calificar(tipo.de, cv) };
  return { ...tipo, cv: unirCv(tipo.cv, cv) };
}

export function sinCv(tipo: Tipo): Tipo {
  if (tipo.clase === 'referencia' || tipo.clase === 'funcion') return tipo;
  if (tipo.clase === 'array') return { ...tipo, de: sinCv(tipo.de) };
  return { ...tipo, cv: SIN_CV };
}

// ─── Reglas ─────────────────────────────────────────────────────────────────────────────────────

/** Por qué un tipo no existe, y dónde lo dice la norma de cada lenguaje. */
export interface Prohibicion {
  readonly mensaje: string;
  /** Apartado de la norma: «[dcl.array] ¶4». */
  readonly regla: string;
}

export type Construido =
  { readonly ok: true; readonly tipo: Tipo } | { readonly ok: false; readonly prohibicion: Prohibicion };

const bien = (tipo: Tipo): Construido => ({ ok: true, tipo });
const mal = (mensaje: string, enCpp: string, enC: string, lenguaje: Lenguaje): Construido => ({
  ok: false,
  prohibicion: { mensaje, regla: lenguaje === 'c' ? enC : enCpp },
});

/** ¿Lleva la función calificadores de su objeto, como `void () const`? */
export const esDeMiembro = (tipo: Tipo): boolean =>
  tipo.clase === 'funcion' && (tipo.cv.length > 0 || tipo.referencia !== null);

export function punteroA(a: Tipo, cv: Cv, lenguaje: Lenguaje): Construido {
  if (a.clase === 'referencia') {
    return mal(
      'No hay punteros a referencias: una referencia no es un objeto, así que no tiene dirección propia que guardar.',
      '[dcl.ref] ¶5',
      '§6.7.7.2',
      lenguaje,
    );
  }
  if (esDeMiembro(a)) {
    return mal(
      'Una función con `const` o `&` detrás es de una clase: para apuntarla hace falta un puntero a miembro, como `S::*`.',
      '[dcl.fct] ¶10',
      '§6.7.7.4',
      lenguaje,
    );
  }
  if (cv.includes('restrict') && a.clase === 'funcion') {
    return mal(
      '`restrict` promete que nadie más toca ese objeto, y una función no es un objeto.',
      '[dcl.ptr] ¶1',
      '§6.7.4.1',
      lenguaje,
    );
  }
  return bien({ clase: 'puntero', a, cv });
}

/** Añade `&` o `&&`. Sobre otra referencia, que llega por un alias, colapsa: solo `&&` y `&&` da `&&`. */
export function referenciaA(a: Tipo, valor: ValorDeReferencia, lenguaje: Lenguaje): Construido {
  if (a.clase === 'referencia') {
    return bien({ ...a, valor: a.valor === 'rvalue' && valor === 'rvalue' ? 'rvalue' : 'lvalue' });
  }
  if (esVoid(a)) {
    return mal(
      'No hay referencias a `void`: una referencia nombra un objeto o una función, y `void` no es ninguna de las dos cosas.',
      '[dcl.ref] ¶1',
      '§6.7.7',
      lenguaje,
    );
  }
  if (esDeMiembro(a)) {
    return mal(
      'Una función con `const` o `&` detrás es de una clase, y no se le puede hacer una referencia.',
      '[dcl.fct] ¶10',
      '§6.7.7',
      lenguaje,
    );
  }
  return bien({ clase: 'referencia', valor, a });
}

export function miembroDe(de: string, a: Tipo, cv: Cv, lenguaje: Lenguaje): Construido {
  if (a.clase === 'referencia') {
    return mal('No hay punteros a un miembro que sea una referencia.', '[dcl.mptr] ¶4', '§6.7.7', lenguaje);
  }
  if (esVoid(a)) {
    return mal(
      'No hay punteros a un miembro de tipo `void`: ninguna clase puede tener uno.',
      '[dcl.mptr] ¶4',
      '§6.7.7',
      lenguaje,
    );
  }
  return bien({ clase: 'miembro', de, a, cv });
}

export function arrayDe(de: Tipo, limite: Limite, lenguaje: Lenguaje): Construido {
  if (de.clase === 'referencia') {
    return mal(
      'No hay arrays de referencias: los elementos de un array son objetos, y una referencia no lo es.',
      '[dcl.array] ¶4',
      '§6.7.7.3',
      lenguaje,
    );
  }
  if (de.clase === 'funcion') {
    return mal(
      'No hay arrays de funciones, porque una función no tiene un tamaño que repetir. Un array de punteros a función sí existe: `(*a[3])(int)`.',
      '[dcl.array] ¶4',
      '§6.7.7.3',
      lenguaje,
    );
  }
  if (esVoid(de)) {
    return mal('No hay arrays de `void`: un `void` no ocupa nada.', '[dcl.array] ¶4', '§6.7.7.3', lenguaje);
  }
  if (de.clase === 'array' && de.limite === null) {
    return mal(
      'Solo el primer corchete puede ir vacío: sin saber cuánto mide cada fila no se sabe dónde empieza la siguiente.',
      '[dcl.array] ¶4',
      '§6.7.7.3',
      lenguaje,
    );
  }
  // En C++ el tipo existe, aunque no se pueda definir ninguno; en C no.
  if (lenguaje === 'c' && de.clase === 'nombrado' && !de.completo) {
    return mal(
      `No se sabe cuánto ocupa \`${de.nombre}\`, porque aquí todavía no está definido del todo: con eso no se puede hacer un array.`,
      '[dcl.array] ¶4',
      '§6.7.7.3',
      lenguaje,
    );
  }
  if (typeof limite === 'number' && limite <= 0) {
    return mal(
      `Un array tiene al menos un elemento, y aquí pone ${limite}.`,
      '[dcl.array] ¶1',
      '§6.7.7.3',
      lenguaje,
    );
  }
  return bien({ clase: 'array', limite, de });
}

export function funcionQue(funcion: Omit<TipoFuncion, 'clase'>, lenguaje: Lenguaje): Construido {
  const { devuelve } = funcion;
  if (devuelve?.clase === 'array') {
    return mal(
      `Una función no puede devolver un array. Puede devolver un puntero${lenguaje === 'c' ? '' : ' o una referencia'} a uno, y entonces hacen falta paréntesis: \`int (*f())[3]\`.`,
      '[dcl.fct] ¶15',
      '§6.7.7.4',
      lenguaje,
    );
  }
  if (devuelve?.clase === 'funcion') {
    return mal(
      'Una función no puede devolver otra función. Puede devolver un puntero a una: `int (*f())(int)`.',
      '[dcl.fct] ¶15',
      '§6.7.7.4',
      lenguaje,
    );
  }
  return bien({ clase: 'funcion', ...funcion });
}

/**
 * El tipo de un parámetro después de los ajustes de [dcl.fct] ¶5: un array pasa a puntero a su primer
 * elemento, una función pasa a puntero a función, y el `const` de encima se quita del tipo de la función.
 */
export function ajustarParametro(tipo: Tipo, paquete = false, cvDeArray: Cv = SIN_CV): ParametroDeTipo {
  if (tipo.clase === 'array') {
    return { tipo: { clase: 'puntero', a: tipo.de, cv: SIN_CV }, cvPropio: cvDeArray, paquete };
  }
  if (tipo.clase === 'funcion') {
    return { tipo: { clase: 'puntero', a: tipo, cv: SIN_CV }, cvPropio: SIN_CV, paquete };
  }
  return { tipo: sinCv(tipo), cvPropio: cvDe(tipo), paquete };
}

// ─── Escritura ──────────────────────────────────────────────────────────────────────────────────

export interface Estilo {
  readonly lenguaje: Lenguaje;
  /** Conserva lo que se escribió y no forma parte del tipo: el `const` de los parámetros o el retorno final. */
  readonly comoSeEscribio?: boolean;
}

const CPP: Estilo = { lenguaje: 'cpp' };

/** Une dos trozos con un espacio solo si hace falta: `int` y `*p` sí; `int` y `[3]`, `*` y `p` no. */
function unir(izquierda: string, derecha: string): string {
  if (izquierda === '' || derecha === '' || /^(?:\[|\.\.\.)/u.test(derecha)) return izquierda + derecha;
  return /[\p{L}\p{N}_>)]$/u.test(izquierda) ? `${izquierda} ${derecha}` : izquierda + derecha;
}

function conCv(cv: Cv, nombre: string): string {
  const atomico = cv.includes('_Atomic') ? `_Atomic(${nombre})` : nombre;
  return [...cv.filter((cual) => cual !== '_Atomic'), atomico].join(' ');
}

const escribirSigno = (valor: ValorDeReferencia): string => (valor === 'lvalue' ? '&' : '&&');

function escribirParametros(tipo: TipoFuncion, estilo: Estilo): string {
  const partes = tipo.parametros.map(({ tipo: suyo, cvPropio, paquete }) => {
    const completo = estilo.comoSeEscribio === true ? calificar(suyo, cvPropio) : suyo;
    return escribirTipo(completo, paquete ? '...' : '', estilo);
  });
  if (tipo.variadica) partes.push('...');
  return partes.length === 0 && estilo.lenguaje === 'c' ? 'void' : partes.join(', ');
}

function colaDeFuncion(tipo: TipoFuncion, estilo: Estilo): string {
  const lanza =
    estilo.comoSeEscribio === true
      ? tipo.noexcept
      : tipo.noLanza === true
        ? 'noexcept'
        : tipo.noLanza === null
          ? tipo.noexcept
          : '';
  return [...tipo.cv, tipo.referencia === null ? '' : escribirSigno(tipo.referencia), lanza]
    .filter((trozo) => trozo !== '')
    .map((trozo) => ` ${trozo}`)
    .join('');
}

const esSufijo = (tipo: Tipo): boolean => tipo.clase === 'array' || tipo.clase === 'funcion';

/**
 * Escribe un tipo como una declaración de `nombre`, o como un tipo sin nombre si se deja vacío, con la
 * misma separación que usa Clang: `int *(*)[3]`, `const char *const p`.
 *
 * Los paréntesis salen solos: `[]` y `()` se pegan al nombre antes que `*`, así que un puntero a un array
 * o a una función necesita paréntesis para que el `*` llegue primero.
 */
export function escribirTipo(tipo: Tipo, nombre = '', estilo: Estilo = CPP): string {
  switch (tipo.clase) {
    case 'fundamental':
    case 'nombrado':
    case 'parametro':
      return unir(conCv(tipo.cv, tipo.nombre), nombre);
    case 'marcador':
      return unir(
        conCv(tipo.cv, tipo.concepto === null ? tipo.forma : `${tipo.concepto} ${tipo.forma}`),
        nombre,
      );
    case 'expresion':
      return unir(conCv(tipo.cv, tipo.texto), nombre);
    case 'puntero':
      return escribirPrefijo('*', tipo.a, tipo.cv, nombre, estilo);
    case 'referencia':
      return escribirPrefijo(escribirSigno(tipo.valor), tipo.a, SIN_CV, nombre, estilo);
    case 'miembro':
      return escribirPrefijo(`${tipo.de}::*`, tipo.a, tipo.cv, nombre, estilo);
    case 'array':
      return escribirTipo(tipo.de, `${nombre}[${escribirLimite(tipo.limite)}]`, estilo);
    case 'funcion': {
      const dentro = `${nombre}(${escribirParametros(tipo, estilo)})${colaDeFuncion(tipo, estilo)}`;
      if (tipo.devuelve === null) return dentro;
      if (estilo.comoSeEscribio === true && tipo.retornoFinal) {
        return `${unir('auto', dentro)} -> ${escribirTipo(tipo.devuelve, '', estilo)}`;
      }
      return escribirTipo(tipo.devuelve, dentro, estilo);
    }
  }
}

function escribirPrefijo(signo: string, a: Tipo, cv: Cv, nombre: string, estilo: Estilo): string {
  if (cv.includes('_Atomic')) {
    const dentro = escribirTipo({ clase: 'puntero', a, cv: SIN_CV }, '', estilo);
    return unir([...cv.filter((cual) => cual !== '_Atomic'), `_Atomic(${dentro})`].join(' '), nombre);
  }
  const conCalificadores = unir(`${signo}${cv.join(' ')}`, nombre);
  return escribirTipo(a, esSufijo(a) ? `(${conCalificadores})` : conCalificadores, estilo);
}

/** ¿Son el mismo tipo? Lo que se escribió y no entra en el tipo, como el `const` de un parámetro, no cuenta. */
export const mismoTipo = (uno: Tipo, otro: Tipo): boolean =>
  escribirTipo(uno) === escribirTipo(otro) && sinNombreDentroDe(uno) === sinNombreDentroDe(otro);

/** Dos clases sin nombre se escriben igual y son dos tipos: las distingue el sitio en el que se definen. */
const sinNombreDentroDe = (tipo: Tipo): string =>
  capasDe(tipo)
    .flatMap((capa) => (capa.clase === 'nombrado' ? (capa.definidaEn ?? []) : []))
    .join(' ');

/** Un tipo y todos los que lleva dentro, empezando por él. */
export function capasDe(tipo: Tipo): readonly Tipo[] {
  switch (tipo.clase) {
    case 'puntero':
    case 'referencia':
    case 'miembro':
      return [tipo, ...capasDe(tipo.a)];
    case 'array':
      return [tipo, ...capasDe(tipo.de)];
    case 'funcion':
      return [
        tipo,
        ...tipo.parametros.flatMap((parametro) => capasDe(parametro.tipo)),
        ...(tipo.devuelve === null ? [] : capasDe(tipo.devuelve)),
      ];
    case 'fundamental':
    case 'nombrado':
    case 'parametro':
    case 'marcador':
    case 'expresion':
      return [tipo];
  }
}

// ─── Tamaño ─────────────────────────────────────────────────────────────────────────────────────

/** Bytes de cada tipo fundamental en el ABI de System V para x86-64, tabla de «Scalar Types». */
const BYTES: Readonly<Record<string, number>> = {
  bool: 1,
  char: 1,
  'signed char': 1,
  'unsigned char': 1,
  char8_t: 1,
  char16_t: 2,
  char32_t: 4,
  wchar_t: 4,
  short: 2,
  'unsigned short': 2,
  int: 4,
  'unsigned int': 4,
  long: 8,
  'unsigned long': 8,
  'long long': 8,
  'unsigned long long': 8,
  float: 4,
  double: 8,
  'long double': 16,
};

/**
 * Cuántos bytes da `sizeof` en x86-64 con Linux, o `null` si no tiene tamaño o no se sabe. El de una
 * referencia es el de aquello a lo que se refiere ([expr.sizeof] ¶2). Un puntero a función miembro ocupa
 * dos palabras en el ABI de Itanium (§2.3): la función y el ajuste de `this`.
 */
export function bytesDe(tipo: Tipo): number | null {
  switch (tipo.clase) {
    case 'fundamental':
      return BYTES[tipo.nombre] ?? null;
    case 'puntero':
      return 8;
    case 'miembro':
      return tipo.a.clase === 'funcion' ? 16 : 8;
    case 'referencia':
      return bytesDe(tipo.a);
    case 'array': {
      const elemento = bytesDe(tipo.de);
      return elemento === null || typeof tipo.limite !== 'number' ? null : elemento * tipo.limite;
    }
    case 'nombrado':
    case 'parametro':
    case 'marcador':
    case 'expresion':
    case 'funcion':
      return null;
  }
}
