/**
 * Una línea de C o de C++ partida en lo que se hace de una vez: cada orden, cada condición y cada parte de la
 * cabecera de un `for`. Solo mira el texto; qué hay en la memoria es cosa de `linea.ts`.
 */
import type { Simbolo } from './expresiones.ts';

/** Unos símbolos seguidos de la línea, como en `slice`. */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

export const ASIGNACIONES = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
export const ABRE = new Set(['(', '[', '{']);
export const CIERRA = new Set([')', ']', '}']);
/** Nombres que pueden ir delante de un paréntesis sin ser una función. */
export const RESERVADAS = new Set(
  'if while for switch return sizeof alignof decltype catch throw else do case default new delete'.split(' '),
);
/** Desde un símbolo hasta donde acaba su expresión: una coma, un punto y coma o un cierre que no es suyo. */
export function hastaElFinal(simbolos: readonly Simbolo[], desde: number): number {
  let abiertos = 0;
  for (let lugar = desde; lugar < simbolos.length; lugar++) {
    const { clase, texto } = simbolos[lugar] ?? { clase: 'signo', texto: '' };
    if (clase !== 'signo') continue;
    if (ABRE.has(texto)) abiertos++;
    else if (CIERRA.has(texto) && --abiertos < 0) return lugar;
    else if (abiertos === 0 && (texto === ',' || texto === ';')) return lugar;
  }
  return simbolos.length;
}

/** Dónde se abrió lo que se cierra en un sitio, o dónde se cierra lo que se abre: −1 si no está en la línea. */
export function pareja(simbolos: readonly Simbolo[], lugar: number, sentido: 1 | -1): number {
  const [mas, menos] = sentido === 1 ? [ABRE, CIERRA] : [CIERRA, ABRE];
  let abiertos = 0;
  for (let k = lugar; k >= 0 && k < simbolos.length; k += sentido) {
    const { clase, texto } = simbolos[k] ?? { clase: 'signo', texto: '' };
    if (clase !== 'signo') continue;
    if (mas.has(texto)) abiertos++;
    else if (menos.has(texto) && --abiertos === 0) return k;
  }
  return -1;
}

/** Los trozos separados por comas entre un paréntesis o una llave y su pareja. */
export function porComas(simbolos: readonly Simbolo[], abierto: number): readonly Tramo[] {
  const partes: Tramo[] = [];
  let desde = abierto + 1;
  while (desde < simbolos.length) {
    const hasta = hastaElFinal(simbolos, desde);
    if (hasta > desde) partes.push({ desde, hasta });
    if (simbolos[hasta]?.texto !== ',') break;
    desde = hasta + 1;
  }
  return partes;
}

/** Una expresión de la línea que se hace entera antes de empezar otra. */
export interface Trozo extends Tramo {
  /** En la cabecera de un `for`, cuál de las tres partes es. */
  readonly clausula: 0 | 1 | 2 | 3;
  /** El lugar del primer trozo de su cabecera, o el suyo si no está en ninguna. */
  readonly grupo: number;
}

export interface Reparto {
  readonly trozos: readonly Trozo[];
  /** Desde qué trozo se repite todo sin salir de la línea, porque el cuerpo del bucle está en ella. */
  readonly bucle: number;
  /** Se hace de principio a fin, sin nada que se pueda saltar. */
  readonly seguida: boolean;
}

/** Lo que puede hacer que una parte de la línea no se ejecute. */
export const CONDICIONES = new Set(['if', 'while', 'for', 'do', 'switch', 'case', 'default']);
const SE_SALTA = new Set([...CONDICIONES, 'else', 'goto', 'return']);

type Abierto = 'grupo' | 'control' | 'para' | 'bloque' | 'lista';

export function repartir(simbolos: readonly Simbolo[]): Reparto {
  const trozos: Trozo[] = [];
  const abiertos: { readonly tipo: Abierto; readonly lugar: number }[] = [];
  let inicio = 0;
  let clausula: Trozo['clausula'] = 0;
  let bucle = Infinity;
  let deLaCabecera = 0;
  const textoEn = (lugar: number): string => simbolos[lugar]?.texto ?? '';
  const cortar = (hasta: number, siguiente: number): void => {
    const grupo = clausula === 0 ? trozos.length : deLaCabecera;
    if (hasta > inicio) trozos.push({ desde: inicio, hasta, clausula, grupo });
    inicio = siguiente;
  };
  const queAbre = (texto: string, lugar: number): Abierto => {
    const antes = textoEn(lugar - 1);
    if (texto === '(') {
      if (antes === 'for') return 'para';
      return ['if', 'while', 'switch', 'constexpr'].includes(antes) ? 'control' : 'grupo';
    }
    if (texto === '[') return 'grupo';
    const dentro = abiertos.at(-1)?.tipo;
    if (antes === '{') return dentro === 'lista' ? 'lista' : 'bloque';
    return ['', ')', ';', '}', 'else', 'do', 'try', ':'].includes(antes) ? 'bloque' : 'lista';
  };
  simbolos.forEach(({ clase, texto }, lugar) => {
    if (texto === 'do' && !(textoEn(lugar + 1) === '{' && lugar + 2 === simbolos.length)) {
      bucle = Math.min(bucle, trozos.length);
    }
    if (clase !== 'signo') return;
    const dentro = abiertos.at(-1)?.tipo;
    if (ABRE.has(texto)) {
      const tipo = queAbre(texto, lugar);
      if (tipo === 'para' || tipo === 'control' || tipo === 'bloque') cortar(lugar, lugar + 1);
      if (tipo === 'para' || tipo === 'control') deLaCabecera = trozos.length;
      if (tipo === 'para') clausula = 1;
      abiertos.push({ tipo, lugar });
      return;
    }
    if (texto === ';') {
      cortar(lugar, lugar + 1);
      if (dentro === 'para') clausula = clausula === 1 ? 2 : 3;
      return;
    }
    if (texto === ',' && (dentro === undefined || dentro === 'bloque' || dentro === 'para')) {
      cortar(lugar, lugar + 1);
      return;
    }
    if (!CIERRA.has(texto)) return;
    const abierto = abiertos.pop();
    const siguiente = textoEn(lugar + 1);
    if (abierto === undefined || abierto.tipo === 'bloque') cortar(lugar, lugar + 1);
    if (abierto?.tipo === 'para' || abierto?.tipo === 'control') {
      cortar(lugar, lugar + 1);
      clausula = 0;
      const deMientras = textoEn(abierto.lugar - 1) === 'while';
      const vacio = siguiente === '' || (siguiente === '{' && lugar + 2 === simbolos.length);
      // `} while (…);` cierra un bucle que empezó más arriba: aquí solo se mira la condición, una vez.
      const colaDeDo = deMientras && abierto.lugar === 2 && textoEn(0) === '}';
      if ((abierto.tipo === 'para' || deMientras) && !vacio && !colaDeDo) {
        const primero = trozos.findIndex((trozo, k) => k >= deLaCabecera && trozo.clausula !== 1);
        bucle = Math.min(bucle, primero < 0 ? trozos.length : primero);
      }
    }
    if (abierto?.tipo === 'grupo' && texto === ')') {
      // `CADA(i, 3) x = i;`: una macro con una orden detrás puede esconder un bucle.
      const nombre = simbolos[abierto.lugar - 1];
      const deMacro =
        nombre?.clase === 'nombre' && !RESERVADAS.has(nombre.texto) && abierto.lugar - 1 === inicio;
      const sigue = simbolos[lugar + 1];
      if (deMacro && (sigue?.clase === 'nombre' || sigue?.texto === '{'))
        bucle = Math.min(bucle, trozos.length);
    }
  });
  cortar(simbolos.length, simbolos.length);
  const seguida =
    bucle === Infinity &&
    !simbolos.some(
      ({ clase, texto }) =>
        (clase === 'nombre' && SE_SALTA.has(texto)) ||
        (clase === 'signo' && ['?', '&&', '||'].includes(texto)),
    );
  return { trozos, bucle, seguida };
}
