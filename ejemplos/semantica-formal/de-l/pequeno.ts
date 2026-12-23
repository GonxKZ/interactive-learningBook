// Las reglas de paso pequeño de L, para un trozo del lenguaje sin funciones.
import type { Nodo } from './arbol.ts';
import {
  bool,
  crea,
  cuenta,
  entero,
  esValor,
  type Fallo,
} from './valores.ts';

// region: estado
/** Lo que falta por hacer, qué celda tiene cada nombre y qué hay en ella. */
export type Estado = {
  resto: Nodo[];
  entorno: Map<string, number>;
  almacen: Map<number, Nodo>;
  salida: string[];
};
// endregion
export type Paso =
  | { regla: string; e: Nodo } // la expresión de después
  | { regla: string; fallo: Fallo }
  | undefined; // no hay ninguna regla

/** Con `true`, cada nombre tiene una sola celda en todo el programa. */
export const modo = { unaTabla: false };

export const empieza = (resto: Nodo[]): Estado => ({
  resto,
  entorno: new Map(),
  almacen: new Map(),
  salida: [],
});
const lee = ({ entorno, almacen }: Estado, nombre: string) =>
  almacen.get(entorno.get(nombre) ?? -1);

// region: expresion
/** Un paso de una expresión que todavía no es un valor. */
export function pasoDe(e: Nodo, estado: Estado): Paso {
  const [a, b] = e.hijos;
  if (e.clase === 'nombre') {
    const v = lee(estado, e.texto);
    return v && { regla: 'nombre', e: v };
  }
  if (e.clase === 'llamada' && b !== undefined)
    return textoDe(e, b, estado);
  if (a === undefined) return undefined;
  if (!esValor(a)) return dentro(e, 0, a, estado); // primero, la izquierda
  if (e.clase === 'unaria') return unaria(e, a);
  if (e.clase !== 'binaria' || b === undefined) return undefined;
  if (e.texto === 'y' || e.texto === 'o') return corta(e.texto, a, b);
  if (!esValor(b)) return dentro(e, 1, b, estado); // y después, la derecha
  const da = cuenta(e.texto, a, b);
  if (typeof da === 'string') return { regla: 'falla', fallo: da };
  return da && { regla: 'cuenta', e: da };
}
/** Si una parte da un paso, el todo también. */
function dentro(e: Nodo, cual: number, parte: Nodo, estado: Estado): Paso {
  const paso = pasoDe(parte, estado);
  if (paso === undefined || 'fallo' in paso) return paso;
  return {
    regla: paso.regla,
    e: { ...e, hijos: e.hijos.with(cual, paso.e) },
  };
}
// endregion

// region: corta
function corta(signo: string, a: Nodo, b: Nodo): Paso {
  if (a.clase !== 'bool') return undefined;
  const decide = signo === 'y' ? 'falso' : 'cierto';
  return a.texto === decide
    ? { regla: `«${signo}» ya se sabe`, e: a }
    : { regla: `«${signo}» sigue`, e: b };
}
// endregion

function unaria({ texto }: Nodo, a: Nodo): Paso {
  if (texto === 'no' && a.clase === 'bool')
    return { regla: 'no', e: bool(a.texto === 'falso') };
  const da = texto === '-' ? cuenta('-', entero(0n), a) : undefined;
  if (typeof da === 'string') return { regla: 'falla', fallo: da };
  return da && { regla: 'cuenta', e: da };
}
/** De la biblioteca solo está `texto`, y para enteros. */
function textoDe(e: Nodo, b: Nodo, estado: Estado): Paso {
  if (!esValor(b)) return dentro(e, 1, b, estado);
  const suya = e.hijos[0]?.texto === 'texto' && b.clase === 'entero';
  return suya
    ? { regla: 'texto', e: crea('texto', `"${b.texto}"`) }
    : undefined;
}

// region: sentencia
/** Un paso de un programa. Se mira solo la primera sentencia. */
export function paso(
  estado: Estado,
): { regla: string; fallo?: Fallo } | undefined {
  const [s, ...resto] = estado.resto;
  if (s === undefined) return undefined;
  const [a, b] = s.hijos;
  const dentroDe = (cual: number, parte: Nodo) => {
    const paso = pasoDe(parte, estado);
    if (paso === undefined || 'fallo' in paso) return paso;
    estado.resto = [{ ...s, hijos: s.hijos.with(cual, paso.e) }, ...resto];
    return { regla: paso.regla };
  };
  const sigue = (regla: string, ...antes: Nodo[]) => {
    estado.resto = [...antes, ...resto];
    return { regla };
  };
  if (s.clase === 'bloque')
    return sigue('bloque', ...s.hijos, vuelveA(estado.entorno));
  if (s.clase === 'vuelve') {
    estado.entorno = ENTORNOS.get(s) ?? estado.entorno;
    return sigue('sale del bloque');
  }
  if (s.clase === 'llamada') {
    if (b === undefined || a?.texto !== 'escribe') return undefined;
    if (!esValor(b)) return dentroDe(1, b);
    estado.salida.push(b.texto.slice(1, -1));
    return sigue('escribe');
  }
  if (a === undefined) return undefined;
  if (!esValor(a)) return dentroDe(0, a);
  switch (s.clase) {
    case 'sea':
    case 'var':
      declara(estado, s.texto, a);
      return sigue('declara');
    case 'asigna':
      estado.almacen.set(estado.entorno.get(s.texto) ?? -1, a);
      return sigue('asigna');
    case 'si': {
      if (a.clase !== 'bool') return undefined;
      const elegido = a.texto === 'cierto' ? b : s.hijos[2];
      return sigue(`si ${a.texto}`, ...(elegido ? [elegido] : []));
    }
    case 'para':
      if (b === undefined) return undefined;
      if (!esValor(b)) return dentroDe(1, b);
      return sigue(...vuelta(s, a, b));
    default:
      return undefined;
  }
}
// endregion

// region: vuelta
/** Una vuelta de un `para`, y detrás el mismo `para` empezando después. */
function vuelta(s: Nodo, a: Nodo, b: Nodo): [string, ...Nodo[]] {
  const [desde, hasta] = [BigInt(a.texto), BigInt(b.texto)];
  if (desde >= hasta) return ['para acaba'];
  const cuerpo = s.hijos[2]?.hijos ?? [];
  const una = crea('bloque', '', crea('sea', s.texto, a), ...cuerpo);
  const otras = { ...s, hijos: s.hijos.with(0, entero(desde + 1n)) };
  return ['para sigue', una, otras];
}
// endregion

// region: declara
/** Una celda nueva, aunque ya hubiera otra variable con ese nombre. */
function declara(estado: Estado, nombre: string, valor: Nodo): void {
  const vieja = modo.unaTabla ? estado.entorno.get(nombre) : undefined;
  const celda = vieja ?? estado.almacen.size;
  estado.almacen.set(celda, valor);
  estado.entorno = new Map(estado.entorno).set(nombre, celda);
}
const ENTORNOS = new WeakMap<Nodo, Map<string, number>>();
/** Lo que queda pendiente al entrar en un bloque, volver a este entorno. */
function vuelveA(entorno: Map<string, number>): Nodo {
  const nodo = crea('vuelve', 'fin del bloque');
  ENTORNOS.set(nodo, entorno);
  return nodo;
}
// endregion
