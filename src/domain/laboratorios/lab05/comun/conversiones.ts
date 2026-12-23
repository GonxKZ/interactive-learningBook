/**
 * Cómo se pasa de una expresión a un tipo: qué se puede ligar a una referencia, qué se convierte y qué
 * conversión es mejor que otra. Es lo que decide si algo compila y qué función se elige.
 *
 * Sigue N4950 [dcl.init.ref] ¶5 para las referencias, [conv] para las conversiones de los tipos que trae el
 * lenguaje y [over.ics.rank] para ordenarlas. Las clases solo se convierten con sus constructores.
 */
import type { ValorDeReferencia } from './arbol.ts';
import {
  calificar,
  cvDe,
  escribirTipo,
  fundamental,
  identidadDe,
  mismoTipo,
  sinCv,
  SIN_CV,
} from './tipos.ts';
import type { Cv, Tipo, TipoFuncion } from './tipos.ts';

export type Categoria = 'lvalue' | 'xvalue' | 'prvalue';

/** Lo que hace falta saber de una expresión para convertirla. */
export interface Operando {
  /** Nunca es una referencia ([expr.type] ¶1). */
  readonly tipo: Tipo;
  readonly categoria: Categoria;
  /** Un `0` o un `nullptr`: se convierte en cualquier puntero. */
  readonly nulo: boolean;
  /** Los bits que ocupa, si es un campo de bits ([class.bit] ¶1). */
  readonly bits?: number | null;
}

/** De mejor a peor: [over.ics.scs], tabla 17; después las que pasan por un constructor, y los `...`. */
export type Rango = 'exacta' | 'promocion' | 'conversion' | 'constructor' | 'puntos';
const ORDEN: readonly Rango[] = ['exacta', 'promocion', 'conversion', 'constructor', 'puntos'];

/** Cómo llega un argumento a un parámetro. */
export interface Conversion {
  readonly rango: Rango;
  /** Añade `const` por dentro, como de `int*` a `const int*`. */
  readonly califica: boolean;
  /** Acaba en `bool` saliendo de un puntero: la peor de su rango ([over.ics.rank] ¶4). */
  readonly dePunteroABool: boolean;
  /** Si el parámetro es una referencia: cuál, y si se liga a lo que ya hay o a un temporal nuevo. */
  readonly enlace: {
    readonly valor: ValorDeReferencia;
    readonly a: Tipo;
    readonly aUnTemporal: boolean;
    readonly deUnRvalue: boolean;
  } | null;
  /** El tipo al que llega, sin la referencia. */
  readonly hacia: Tipo;
}

/** Los constructores de una clase que valen para convertir: reciben un argumento y no son `explicit`. */
export type Constructores = (clase: string) => readonly TipoFuncion[];

const ENTEROS_PEQUENOS = new Set([
  'bool',
  'char',
  'signed char',
  'unsigned char',
  'char8_t',
  'char16_t',
  'wchar_t',
  'short',
  'unsigned short',
]);
const RANGO_DE_ENTERO = ['int', 'long', 'long long'];
const REALES = ['float', 'double', 'long double'];

export const esReal = (tipo: Tipo): boolean => tipo.clase === 'fundamental' && REALES.includes(tipo.nombre);

export const esEnum = (tipo: Tipo): boolean => tipo.clase === 'nombrado' && tipo.clave === 'enum';

/** Un `enum` sin `class`: vale donde se espera un entero ([conv.prom] ¶3). */
export const esEnumSuelto = (tipo: Tipo): boolean =>
  tipo.clase === 'nombrado' && tipo.clave === 'enum' && tipo.conAmbito !== true;

/** `true` para las clases: las que tienen constructores. De un nombre de la biblioteca no se sabe nada. */
export const esClase = (tipo: Tipo): boolean => tipo.clase === 'nombrado' && tipo.clave !== 'enum';

export const esNulo = (tipo: Tipo): boolean => tipo.clase === 'nombrado' && tipo.nombre === 'std::nullptr_t';

/** Un tipo aritmético: un entero, un carácter, `bool` o un real. */
export const esAritmetico = (tipo: Tipo): boolean =>
  tipo.clase === 'fundamental' &&
  (ENTEROS_PEQUENOS.has(tipo.nombre) ||
    REALES.includes(tipo.nombre) ||
    /\b(?:int|long|char32_t)\b/u.test(tipo.nombre));

export const esEntero = (tipo: Tipo): boolean => esAritmetico(tipo) && !esReal(tipo);

/** Un entero pequeño pasa a `int`, y un `enum` también ([conv.prom]). */
export function promocionar(tipo: Tipo): Tipo {
  if (esEnumSuelto(tipo)) return fundamental('int');
  if (tipo.clase !== 'fundamental') return tipo;
  if (tipo.nombre === 'char32_t') return fundamental('unsigned int');
  return ENTEROS_PEQUENOS.has(tipo.nombre) ? fundamental('int') : sinCv(tipo);
}

/**
 * El tipo con el que un campo de bits entra en una cuenta: si todos sus valores caben en un `int`, es un
 * `int`, aunque se declarase `unsigned` o `long` ([conv.prom] ¶5).
 */
export function promocionarBits(tipo: Tipo, bits: number | null | undefined): Tipo {
  if (bits === null || bits === undefined || !esEntero(tipo)) return promocionar(tipo);
  const sinSigno = tipo.clase === 'fundamental' && /^unsigned|^char\d|^bool$/u.test(tipo.nombre);
  if (bits < 32 || (bits === 32 && !sinSigno)) return fundamental('int');
  return bits === 32 ? fundamental('unsigned int') : promocionar(tipo);
}

/** El tipo común de dos operandos aritméticos ([expr.arith.conv] ¶1). */
export function tipoComun(uno: Tipo, otro: Tipo): Tipo {
  if (esReal(uno) || esReal(otro)) {
    const nivel = (tipo: Tipo) => (tipo.clase === 'fundamental' ? REALES.indexOf(tipo.nombre) : -1);
    return fundamental(REALES[Math.max(nivel(uno), nivel(otro))] ?? 'double');
  }
  const [a, b] = [enteroDe(promocionar(uno)), enteroDe(promocionar(otro))];
  const rango = Math.max(a.rango, b.rango);
  // Si el que no tiene signo es de menor rango, cabe en el otro: en x86-64, `unsigned int` cabe en `long`.
  const sinSigno = (a.sinSigno && a.rango === rango) || (b.sinSigno && b.rango === rango);
  // `long` y `long long` ocupan lo mismo: un `unsigned long` no cabe en un `long long`.
  const noCabe = rango === 2 && ((a.sinSigno && a.rango === 1) || (b.sinSigno && b.rango === 1));
  return fundamental(`${sinSigno || noCabe ? 'unsigned ' : ''}${RANGO_DE_ENTERO[rango] ?? 'int'}`);
}

function enteroDe(tipo: Tipo): { rango: number; sinSigno: boolean } {
  const nombre = tipo.clase === 'fundamental' ? tipo.nombre : 'int';
  return {
    rango: RANGO_DE_ENTERO.indexOf(nombre.replace(/^unsigned /u, '')),
    sinSigno: nombre.startsWith('unsigned'),
  };
}

/** Un array pasa a puntero a su primer elemento y una función a puntero a ella ([conv.array], [conv.func]). */
export function decaer(tipo: Tipo): Tipo {
  if (tipo.clase === 'array') return { clase: 'puntero', a: tipo.de, cv: SIN_CV };
  if (tipo.clase === 'funcion') return { clase: 'puntero', a: tipo, cv: SIN_CV };
  return tipo;
}

/** El tipo de una expresión convertida en prvalue: sin `const` encima, salvo en una clase ([expr.type] ¶2). */
export function comoValor(tipo: Tipo): Tipo {
  const suyo = decaer(tipo);
  return esClase(suyo) ? suyo : sinCv(suyo);
}

const contiene = (mas: Cv, menos: Cv): boolean => menos.every((cual) => mas.includes(cual));

const sinNoexcept = (tipo: TipoFuncion): TipoFuncion => ({ ...tipo, noLanza: false, noexcept: '' });

/** ¿Son el mismo tipo si se olvidan todos los `const` y `volatile`? ([conv.qual] ¶2) */
export function similares(uno: Tipo, otro: Tipo): boolean {
  if (uno.clase === 'puntero' && otro.clase === 'puntero') return similares(uno.a, otro.a);
  if (uno.clase === 'miembro' && otro.clase === 'miembro')
    return uno.de === otro.de && similares(uno.a, otro.a);
  if (uno.clase === 'array' && otro.clase === 'array') {
    const [suyo, rival] = [uno.limite, otro.limite];
    return (suyo === rival || suyo === null || rival === null) && similares(uno.de, otro.de);
  }
  return mismoTipo(sinCv(uno), sinCv(otro));
}

/**
 * ¿Se puede ir de «puntero a `desde`» a «puntero a `hacia`» solo añadiendo calificadores? Si se añade
 * alguno en un nivel de dentro, todos los de fuera tienen que llevar `const`: si no, por ahí se colaría la
 * dirección de un objeto `const` en un puntero que deja escribirlo ([conv.qual] ¶3).
 */
export function admiteCalificar(desde: Tipo, hacia: Tipo, todosConst = true): boolean {
  const [tiene, pide] = [cvDe(desde), cvDe(hacia)];
  if (!contiene(pide, tiene)) return false;
  if (pide.length > tiene.length && !todosConst) return false;
  // El `const` de un array es el de sus elementos: se mira al llegar a ellos. Olvidar cuántos tiene cuenta como
  // un cambio más.
  if (desde.clase === 'array' && hacia.clase === 'array') {
    const olvida = hacia.limite === null && todosConst;
    return (desde.limite === hacia.limite || olvida) && admiteCalificar(desde.de, hacia.de, todosConst);
  }
  const siguen = todosConst && pide.includes('const');
  if (desde.clase === 'puntero' && hacia.clase === 'puntero')
    return admiteCalificar(desde.a, hacia.a, siguen);
  if (desde.clase === 'miembro' && hacia.clase === 'miembro') {
    return desde.de === hacia.de && admiteCalificar(desde.a, hacia.a, siguen);
  }
  if (desde.clase === 'funcion' && hacia.clase === 'funcion') {
    return mismoTipo(desde, hacia) || mismoTipo(sinNoexcept(desde), hacia);
  }
  return similares(desde, hacia);
}

const conversion = (hacia: Tipo, rango: Rango, mas: Partial<Conversion> = {}): Conversion => ({
  rango,
  califica: false,
  dePunteroABool: false,
  enlace: null,
  hacia,
  ...mas,
});

/** Un argumento que cae en los puntos suspensivos: vale cualquiera, y es lo último que se elige. */
export const EN_LOS_PUNTOS = conversion(fundamental('int'), 'puntos');

/** La conversión implícita de una expresión a un tipo, o `null` si no la hay. */
export function convertir(desde: Operando, hacia: Tipo, constructores: Constructores): Conversion | null {
  return hacia.clase === 'referencia'
    ? aReferencia(desde, hacia.valor, hacia.a, constructores)
    : aValor(desde, hacia, constructores);
}

/** Un array visto por una referencia que no dice cuántos elementos tiene. */
const comoLaVe = (referida: Tipo, tipo: Tipo): Tipo =>
  referida.clase === 'array' && tipo.clase === 'array' ? { ...tipo, limite: referida.limite } : tipo;

function aReferencia(
  desde: Operando,
  valor: ValorDeReferencia,
  a: Tipo,
  constructores: Constructores,
): Conversion | null {
  const relacionada = similares(a, desde.tipo);
  const compatible = admiteCalificar(desde.tipo, a);
  const deUnRvalue = desde.categoria !== 'lvalue';
  // Ligar `const int* const&` a un `int*` añade un `const` por dentro. El de fuera no cuenta, y tampoco olvidar
  // cuántos elementos tiene un array. Lo aclara C++26 (N5050, [over.ics.ref] ¶1.2 y ¶1.4), y ya lo hacen GCC y
  // Clang. En las funciones, que solo pueden perder un `noexcept`, los dos siguen con C++23: ligar no cambia nada.
  const directa = conversion(a, 'exacta', {
    califica: a.clase !== 'funcion' && !mismoTipo(sinCv(a), comoLaVe(a, sinCv(desde.tipo))),
    enlace: { valor, a, aUnTemporal: false, deUnRvalue },
  });
  if (valor === 'lvalue') {
    if (!deUnRvalue && compatible) return directa;
    const cv = cvDe(a);
    if (!cv.includes('const') || cv.includes('volatile')) return null;
  }
  if ((deUnRvalue || desde.tipo.clase === 'funcion') && compatible) return directa;
  // Una referencia a rvalue no se liga a un lvalue de su mismo tipo, ni ninguna pierde un `const`.
  if (relacionada && ((valor === 'rvalue' && !deUnRvalue) || !contiene(cvDe(a), cvDe(desde.tipo))))
    return null;
  const creado = aValor(desde, sinCv(a), constructores);
  return creado === null
    ? null
    : { ...creado, hacia: a, enlace: { valor, a, aUnTemporal: true, deUnRvalue: true } };
}

function aValor(desde: Operando, hacia: Tipo, constructores: Constructores): Conversion | null {
  const tipo = comoValor(desde.tipo);
  if (hacia.clase === 'array' || hacia.clase === 'funcion') return null;
  if (hacia.clase === 'nombrado' && esClase(hacia) && !esNulo(hacia))
    return aClase(desde, hacia, constructores);
  if (esNulo(hacia)) {
    if (esNulo(tipo)) return conversion(hacia, 'exacta');
    return desde.nulo ? conversion(hacia, 'conversion') : null;
  }
  if (esAritmetico(hacia)) {
    const aBool = hacia.clase === 'fundamental' && hacia.nombre === 'bool';
    if (mismoTipo(tipo, sinCv(hacia))) return conversion(hacia, 'exacta');
    if (esAritmetico(tipo) || esEnumSuelto(tipo)) {
      const promociona =
        mismoTipo(promocionarBits(tipo, desde.bits), sinCv(hacia)) ||
        (tipo.clase === 'fundamental' && tipo.nombre === 'float' && escribirTipo(sinCv(hacia)) === 'double');
      return conversion(hacia, promociona ? 'promocion' : 'conversion');
    }
    if (aBool && (tipo.clase === 'puntero' || tipo.clase === 'miembro')) {
      return conversion(hacia, 'conversion', { dePunteroABool: true });
    }
    return null;
  }
  if (hacia.clase === 'puntero' || hacia.clase === 'miembro') {
    if (desde.nulo || esNulo(tipo)) return conversion(hacia, 'conversion');
    if (tipo.clase !== hacia.clase) return null;
    if (tipo.clase === 'miembro' && hacia.clase === 'miembro' && tipo.de !== hacia.de) return null;
    if (admiteCalificar(tipo.a, hacia.a)) {
      return conversion(hacia, 'exacta', { califica: !mismoTipo(sinCv(tipo), sinCv(hacia)) });
    }
    const aVoid =
      hacia.clase === 'puntero' && escribirTipo(sinCv(hacia.a)) === 'void' && tipo.a.clase !== 'funcion';
    const [pide, tiene] = [cvDe(hacia.a), cvDe(tipo.a)];
    return aVoid && contiene(pide, tiene)
      ? conversion(hacia, 'conversion', { califica: pide.length > tiene.length })
      : null;
  }
  return mismoTipo(tipo, sinCv(hacia)) ? conversion(hacia, 'exacta') : null;
}

/** A una clase se llega copiando o moviendo otra igual, o por uno de sus constructores ([over.best.ics] ¶6). */
function aClase(desde: Operando, hacia: Tipo, constructores: Constructores): Conversion | null {
  if (mismoTipo(sinCv(desde.tipo), sinCv(hacia))) {
    // El constructor de copia recibe un `const S&`: a un objeto `volatile` no se le puede ligar.
    return desde.categoria !== 'prvalue' && cvDe(desde.tipo).includes('volatile')
      ? null
      : conversion(hacia, 'exacta');
  }
  if (hacia.clase !== 'nombrado') return null;
  const sirven = constructores(identidadDe(hacia)).flatMap((constructor) => {
    const [parametro] = constructor.parametros;
    const suya = parametro === undefined ? null : convertir(desde, parametro.tipo, () => []);
    return suya === null ? [] : [suya];
  });
  return elegir(sirven.map((una) => [una])).clase === 'una' ? conversion(hacia, 'constructor') : null;
}

// ─── Cuál es mejor ──────────────────────────────────────────────────────────────────────────────

/** Negativo si la primera es mejor, positivo si lo es la segunda, y 0 si no se distinguen. */
export function comparar(una: Conversion, otra: Conversion): number {
  const porRango = ORDEN.indexOf(una.rango) - ORDEN.indexOf(otra.rango);
  if (porRango !== 0) return porRango;
  // Dos caminos por constructores solo se comparan si son por el mismo, y aquí es el de la misma clase.
  if (una.rango === 'constructor' && !mismoTipo(sinCv(una.hacia), sinCv(otra.hacia))) return 0;
  if (una.dePunteroABool !== otra.dePunteroABool) return una.dePunteroABool ? 1 : -1;
  if (una.califica !== otra.califica) return una.califica ? 1 : -1;
  const [a, b] = [una.enlace, otra.enlace];
  if (a !== null && b !== null && a.valor !== b.valor) {
    if (a.a.clase === 'funcion' && b.a.clase === 'funcion') return a.valor === 'lvalue' ? -1 : 1;
    if ((a.valor === 'rvalue' ? a : b).deUnRvalue) return a.valor === 'rvalue' ? -1 : 1;
  }
  if (!similares(una.hacia, otra.hacia)) return 0;
  const [suyo, rival] = [una.hacia, otra.hacia];
  if (una.califica && 'a' in suyo && 'a' in rival) {
    const porDentro = menosCalificado(suyo.a, rival.a);
    if (porDentro !== 0) return porDentro;
  }
  return a === null || b === null ? 0 : menosCalificado(a.a, b.a);
}

/** De dos tipos que se distinguen en sus `const` y `volatile`, gana aquel cuyo puntero se convierte en el del otro. */
function menosCalificado(uno: Tipo, otro: Tipo): number {
  if (mismoTipo(uno, otro)) return 0;
  if (admiteCalificar(uno, otro)) return -1;
  return admiteCalificar(otro, uno) ? 1 : 0;
}

export type Eleccion =
  | { readonly clase: 'una'; readonly cual: number }
  | { readonly clase: 'ninguna' }
  | { readonly clase: 'ambigua'; readonly entre: readonly number[] };

/**
 * La mejor de varias candidatas, cada una con las conversiones de sus argumentos: la que no es peor en
 * ninguno y es mejor en alguno que todas las demás ([over.match.best.general] ¶2).
 */
export function elegir(
  candidatas: readonly (readonly Conversion[])[],
  /** Cuánto se ha retocado cada una para que valga. A igualdad de conversiones, gana la menos retocada. */
  retoques: readonly number[] = [],
): Eleccion {
  if (candidatas.length === 0) return { clase: 'ninguna' };
  const gana = (i: number, j: number): boolean => {
    const cuentas = (candidatas[i] ?? []).map((suya, posicion) => {
      const rival = candidatas[j]?.[posicion];
      return rival === undefined ? 0 : comparar(suya, rival);
    });
    if (cuentas.some((cuenta) => cuenta > 0)) return false;
    return cuentas.some((cuenta) => cuenta < 0) || (retoques[i] ?? 0) < (retoques[j] ?? 0);
  };
  const cual = candidatas.findIndex((_, i) => candidatas.every((__, j) => i === j || gana(i, j)));
  if (cual !== -1) return { clase: 'una', cual };
  const entre = candidatas.flatMap((_, i) => (candidatas.some((__, j) => gana(j, i)) ? [] : [i]));
  return { clase: 'ambigua', entre };
}

/** El tipo de un operando con más calificadores, para construir `const T&` y compañía. */
export const constante = (tipo: Tipo): Tipo => calificar(tipo, ['const']);

/**
 * Lo mismo que `convertir`, mirando además que un campo de bits no tiene dirección: una referencia a él sin
 * `const` no compila, y con `const` se liga a una copia de su valor ([class.bit] ¶3). Va aparte porque al
 * elegir entre varias funciones no se tiene en cuenta ([over.best.ics.general] ¶2): se elige, y luego falla.
 */
export function ligar(desde: Operando, hacia: Tipo, constructores: Constructores): Conversion | null {
  const suya = convertir(desde, hacia, constructores);
  const enlace = suya?.enlace ?? null;
  if (suya === null || enlace === null || enlace.aUnTemporal || (desde.bits ?? null) === null) return suya;
  const admite = enlace.valor === 'rvalue' || cvDe(enlace.a).join() === 'const';
  return admite ? { ...suya, enlace: { ...enlace, aUnTemporal: true } } : null;
}
