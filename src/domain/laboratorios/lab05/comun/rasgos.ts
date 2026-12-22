/**
 * Los conceptos y los rasgos de la biblioteca que se saben contestar mirando solo el tipo: `std::integral<T>`,
 * `std::is_pointer_v<T>`, `std::same_as<T, U>`. N4950 [concepts.lang] y [meta.unary].
 */
import { convertir, esAritmetico, esClase, esEntero, esEnum, esReal } from './conversiones.ts';
import type { Operando } from './conversiones.ts';
import type { Valor } from './huecos.ts';
import { cvDe, escribirTipo, esVoid, mismoTipo, sinCv } from './tipos.ts';
import type { Tipo } from './tipos.ts';

export interface Respondido {
  readonly cumple: boolean;
  readonly porque: string;
}

const escrito = (tipo: Tipo): string => `\`${escribirTipo(tipo)}\``;

const SIN_SIGNO = new Set([
  'bool',
  'unsigned char',
  'char8_t',
  'char16_t',
  'char32_t',
  'unsigned short',
  'unsigned int',
  'unsigned long',
  'unsigned long long',
]);

const deReferencia = (tipo: Tipo): boolean => tipo.clase === 'referencia';
const esSinSigno = (tipo: Tipo): boolean => tipo.clase === 'fundamental' && SIN_SIGNO.has(tipo.nombre);

interface Pregunta {
  readonly cierta: (tipo: Tipo) => boolean;
  /** «un entero»: lo que habría que ser. */
  readonly que: string;
}

const PREGUNTAS: Readonly<Record<string, Pregunta>> = {
  integral: { cierta: esEntero, que: 'un tipo entero' },
  signed_integral: { cierta: (tipo) => esEntero(tipo) && !esSinSigno(tipo), que: 'un entero con signo' },
  unsigned_integral: { cierta: (tipo) => esEntero(tipo) && esSinSigno(tipo), que: 'un entero sin signo' },
  floating_point: { cierta: esReal, que: 'un tipo de coma flotante' },
  is_integral_v: { cierta: esEntero, que: 'un tipo entero' },
  is_floating_point_v: { cierta: esReal, que: 'un tipo de coma flotante' },
  is_arithmetic_v: { cierta: esAritmetico, que: 'un número' },
  is_pointer_v: { cierta: ({ clase }) => clase === 'puntero', que: 'un puntero' },
  is_reference_v: { cierta: deReferencia, que: 'una referencia' },
  is_lvalue_reference_v: {
    cierta: (tipo) => tipo.clase === 'referencia' && tipo.valor === 'lvalue',
    que: 'una referencia con `&`',
  },
  is_rvalue_reference_v: {
    cierta: (tipo) => tipo.clase === 'referencia' && tipo.valor === 'rvalue',
    que: 'una referencia con `&&`',
  },
  is_const_v: { cierta: (tipo) => cvDe(tipo).includes('const'), que: '`const` por fuera' },
  is_array_v: { cierta: ({ clase }) => clase === 'array', que: 'un array' },
  is_function_v: { cierta: ({ clase }) => clase === 'funcion', que: 'una función' },
  is_void_v: { cierta: esVoid, que: '`void`' },
  is_enum_v: { cierta: esEnum, que: 'un `enum`' },
  is_class_v: {
    cierta: (tipo) => tipo.clase === 'nombrado' && (tipo.clave === 'class' || tipo.clave === 'struct'),
    que: 'una clase',
  },
  is_member_pointer_v: { cierta: ({ clase }) => clase === 'miembro', que: 'un puntero a miembro' },
};

const COMPARACIONES = new Set(['equality_comparable', 'totally_ordered']);

/** Un valor de ese tipo recién hecho, como lo da `std::declval`. */
export const recienHecho = (tipo: Tipo): Operando =>
  tipo.clase === 'referencia'
    ? {
        tipo: tipo.a,
        categoria: tipo.valor === 'lvalue' || tipo.a.clase === 'funcion' ? 'lvalue' : 'xvalue',
        nulo: false,
      }
    : { tipo, categoria: 'xvalue', nulo: false };

/**
 * Una clase de la que aquí no se conocen todos los constructores ni los operadores, o un puntero a ella: puede
 * que herede de otra, y entonces un `D *` se convierte en `B *`.
 */
function esOpaca(tipo: Tipo): boolean {
  const directo = tipo.clase === 'referencia' ? tipo.a : tipo;
  return esClase(directo.clase === 'puntero' ? directo.a : directo);
}

/** Si se cumple y por qué, o `null` si con mirar el tipo no basta. */
export function preguntar(nombre: string, argumentos: readonly Valor[]): Respondido | null {
  const cual = nombre.replace(/^std::/u, '');
  const [primero, segundo] = argumentos.map((uno) => (uno.clase === 'tipo' ? uno.tipo : null));
  if (primero === undefined || primero === null) return null;
  const pregunta = PREGUNTAS[cual];
  if (pregunta !== undefined && argumentos.length === 1) {
    // De un nombre de la biblioteca no se sabe si es una clase, un `enum` o un alias de otra cosa.
    if (cual === 'is_class_v' && primero.clase === 'nombrado' && primero.clave === null) return null;
    const cumple = pregunta.cierta(primero);
    const deReferente =
      !cumple && primero.clase === 'referencia' && pregunta.cierta(primero.a)
        ? ` Lo es ${escrito(primero.a)}, y una referencia es otro tipo.`
        : '';
    return {
      cumple,
      porque: `${escrito(primero)} ${cumple ? 'es' : 'no es'} ${pregunta.que}.${deReferente}`,
    };
  }
  if (COMPARACIONES.has(cual) && argumentos.length === 1) {
    const suyo = sinCv(primero.clase === 'referencia' ? primero.a : primero);
    if (esClase(suyo)) return null;
    const cumple =
      esAritmetico(suyo) ||
      esEnum(suyo) ||
      suyo.clase === 'puntero' ||
      // Un array y una función llegan a la comparación como punteros.
      suyo.clase === 'funcion' ||
      suyo.clase === 'array' ||
      (cual === 'equality_comparable' && suyo.clase === 'miembro');
    return {
      cumple,
      porque: `Dos \`${escribirTipo(suyo)}\` ${cumple ? 'se pueden comparar' : 'no se pueden comparar'}.`,
    };
  }
  if (segundo === undefined || segundo === null || argumentos.length !== 2) return null;
  if (cual === 'same_as' || cual === 'is_same_v') {
    const cumple = mismoTipo(primero, segundo);
    return {
      cumple,
      porque: `${escrito(primero)} y ${escrito(segundo)} ${cumple ? 'son el mismo tipo' : 'son tipos distintos'}.`,
    };
  }
  if (cual === 'convertible_to') return aOtro(primero, segundo);
  return null;
}

function aOtro(desde: Tipo, hacia: Tipo): Respondido | null {
  if (esVoid(desde) || esVoid(hacia)) {
    const cumple = esVoid(desde) && esVoid(hacia);
    return {
      cumple,
      porque: `De ${escrito(desde)} a ${escrito(hacia)} ${cumple ? 'no hay nada que convertir' : 'no hay conversión'}.`,
    };
  }
  if ((esOpaca(desde) || esOpaca(hacia)) && !mismoTipo(sinReferencia(desde), sinReferencia(hacia)))
    return null;
  const operando = recienHecho(desde);
  const cumple = convertir(operando, hacia, () => []) !== null;
  return {
    cumple,
    porque: `De ${escrito(desde)} a ${escrito(hacia)} ${cumple ? 'se pasa sin tener que pedirlo' : 'no hay conversión que valga sin pedirla a propósito'}.`,
  };
}

const sinReferencia = (tipo: Tipo): Tipo => sinCv(tipo.clase === 'referencia' ? tipo.a : tipo);
