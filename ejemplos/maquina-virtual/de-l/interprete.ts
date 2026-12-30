// El intérprete de «Un intérprete que recorre el árbol», adaptado a este
// árbol. Los mensajes van a `cuenta.escribe`, para poder compararlos.
import type { Binaria, Bloque, Declaracion, Expresion } from './arbol.ts';
import type { Funcion, Inicial, Para, Sentencia, Sitio } from './arbol.ts';
import { Fallo } from './maquina.ts';

type Orden = Exclude<Sentencia, { clase: 'declara' }>;

// region: valores
export type Valor =
  | bigint // un Ent
  | number // un Num
  | boolean
  | string
  | null // lo que devuelve una función que no devuelve nada
  | Estructura
  | Clausura
  | Nativa;
export type Estructura = {
  clase: 'estructura';
  campos: Map<string, Valor>;
};
// endregion
export type Nativa = (argumentos: Valor[], sitio: Sitio) => Valor;

// region: entornos
export type Celda = { valor: Valor };
export type Entorno = {
  nombre: string;
  celda: Celda;
  fuera: Entorno | null;
};

function busca(nombre: string, entorno: Entorno | null): Celda {
  let aqui = entorno;
  while (aqui !== null) {
    if (aqui.nombre === nombre) return aqui.celda;
    aqui = aqui.fuera;
  }
  throw new Error(`nadie ha declarado ${nombre}`);
}
// endregion

// region: clausuras
export type Clausura = {
  clase: 'clausura';
  codigo: Funcion;
  entorno: Entorno | null;
};
// endregion

// region: presupuesto
export const cuenta = {
  gastado: 0,
  limite: 1_000_000,
  escribe: (linea: string): void => console.log(linea),
};

function gasta(unidades: number, sitio: Sitio): void {
  const quedan = cuenta.limite - cuenta.gastado;
  cuenta.gastado += Math.min(unidades, quedan);
  if (unidades > quedan) throw new Fallo('presupuesto-agotado', sitio);
}
// endregion

// region: evaluar
export function evaluar(e: Expresion, entorno: Entorno | null): Valor {
  switch (e.clase) {
    case 'literal':
      return e.valor;
    case 'nombre':
      return busca(e.nombre, entorno).valor;
    case 'unaria':
      return unaria(e.signo, evaluar(e.a, entorno), e.sitio);
    case 'binaria':
      return binaria(e, entorno);
    case 'funcion':
      return { clase: 'clausura', codigo: e, entorno };
    case 'llamada': {
      const quien = evaluar(e.funcion, entorno);
      const valores: Valor[] = [];
      for (const a of e.argumentos) valores.push(evaluar(a, entorno));
      return llamar(quien, valores, e.sitio);
    }
    case 'campo':
      return campoDe(evaluar(e.de, entorno), e.campo);
    case 'estructura':
      return conCampos(new Map(), e.campos, entorno);
    case 'con':
      return conCampos(
        camposDe(evaluar(e.de, entorno)),
        e.campos,
        entorno,
      );
  }
}
// endregion

// region: binaria
function binaria(e: Binaria, entorno: Entorno | null): Valor {
  const a = evaluar(e.a, entorno);
  if (e.signo === 'y') return a === false ? false : evaluar(e.b, entorno);
  if (e.signo === 'o') return a === true ? true : evaluar(e.b, entorno);
  const b = evaluar(e.b, entorno);
  if (typeof a === 'bigint' && typeof b === 'bigint')
    return conEnteros(e.signo, a, b, e.sitio);
  if (typeof a === 'number' && typeof b === 'number')
    return conReales(e.signo, a, b);
  if (typeof a === 'string' && typeof b === 'string')
    return conTextos(e.signo, a, b, e.sitio);
  return e.signo === '==' ? a === b : a !== b;
}
// endregion

// region: enteros
const MAYOR = 2n ** 63n - 1n;
const MENOR = -MAYOR - 1n;

function siCabe(n: bigint, sitio: Sitio): bigint {
  if (n > MAYOR || n < MENOR) throw new Fallo('desbordamiento', sitio);
  return n;
}

function conEnteros(
  signo: string,
  a: bigint,
  b: bigint,
  sitio: Sitio,
): Valor {
  if ((signo === '/' || signo === '%') && b === 0n)
    throw new Fallo('division-por-cero', sitio);
  if (signo === '+') return siCabe(a + b, sitio);
  if (signo === '-') return siCabe(a - b, sitio);
  if (signo === '*') return siCabe(a * b, sitio);
  if (signo === '/') return siCabe(a / b, sitio);
  if (signo === '%') return a % b;
  return compara(signo, a, b);
}
// endregion

// region: textos
const bytes = (texto: string): number => Buffer.byteLength(texto);

/** Una unidad por cada 64 bytes enteros. */
const coste = (cuantos: number): number => Math.floor(cuantos / 64);

function conTextos(
  signo: string,
  a: string,
  b: string,
  sitio: Sitio,
): Valor {
  if (signo === '++') {
    gasta(coste(bytes(a) + bytes(b)), sitio);
    return a + b;
  }
  gasta(coste(Math.min(bytes(a), bytes(b))), sitio);
  return signo === '==' ? a === b : a !== b;
}
// endregion

function conReales(signo: string, a: number, b: number): Valor {
  if (signo === '+') return a + b;
  if (signo === '-') return a - b;
  if (signo === '*') return a * b;
  if (signo === '/') return a / b;
  if (signo === '%') return a % b;
  return compara(signo, a, b);
}

function compara<N extends bigint | number>(signo: string, a: N, b: N) {
  if (signo === '==') return a === b;
  if (signo === '!=') return a !== b;
  if (signo === '<') return a < b;
  if (signo === '<=') return a <= b;
  if (signo === '>') return a > b;
  return a >= b;
}

function unaria(signo: string, a: Valor, sitio: Sitio): Valor {
  if (signo === 'no') return a === false;
  return typeof a === 'bigint' ? siCabe(-a, sitio) : -Number(a);
}

// region: llamar
export function llamar(
  quien: Valor,
  valores: Valor[],
  sitio: Sitio,
): Valor {
  if (typeof quien === 'function') return quien(valores, sitio);
  const { codigo, entorno } = comoClausura(quien);
  gasta(1, sitio);
  let dentro = entorno;
  for (const [i, valor] of valores.entries()) {
    const nombre = codigo.parametros[i]?.nombre ?? '';
    dentro = { nombre, celda: { valor }, fuera: dentro };
  }
  return bloque(codigo.cuerpo, dentro) ?? null;
}
// endregion

function comoEntero(valor: Valor): bigint {
  if (typeof valor === 'bigint') return valor;
  throw new Error('aquí hacía falta un entero');
}

function comoClausura(valor: Valor): Clausura {
  if (typeof valor === 'object' && valor?.clase === 'clausura')
    return valor;
  throw new Error('aquí hacía falta una función');
}

// region: estructuras
function camposDe(valor: Valor): Map<string, Valor> {
  if (typeof valor === 'object' && valor?.clase === 'estructura')
    return valor.campos;
  throw new Error('aquí hacía falta una estructura');
}

function campoDe(valor: Valor, campo: string): Valor {
  return camposDe(valor).get(campo) ?? null;
}

function conCampos(
  originales: Map<string, Valor>,
  nuevos: Inicial[],
  entorno: Entorno | null,
): Estructura {
  const campos = new Map(originales);
  for (const { campo, valor } of nuevos)
    campos.set(campo, evaluar(valor, entorno));
  return { clase: 'estructura', campos };
}
// endregion

// region: bloque
function bloque(
  { sentencias }: Bloque,
  fuera: Entorno | null,
): Valor | undefined {
  let entorno = fuera;
  for (const s of sentencias) {
    if (s.clase === 'declara') {
      const celda = { valor: evaluar(s.valor, entorno) };
      entorno = { nombre: s.nombre, celda, fuera: entorno };
    } else {
      const devuelto = ejecutar(s, entorno);
      if (devuelto !== undefined) return devuelto;
    }
  }
  return undefined;
}
// endregion

// region: ejecutar
function ejecutar(s: Orden, entorno: Entorno | null): Valor | undefined {
  switch (s.clase) {
    case 'asigna': {
      const valor = evaluar(s.valor, entorno);
      busca(s.nombre, entorno).valor = valor;
      return undefined;
    }
    case 'expresion':
      evaluar(s.expresion, entorno);
      return undefined;
    case 'devuelve':
      return s.valor === null ? null : evaluar(s.valor, entorno);
    case 'si':
      if (evaluar(s.condicion, entorno) === true)
        return bloque(s.si, entorno);
      return s.no === null ? undefined : bloque(s.no, entorno);
    case 'para':
      return para(s, entorno);
  }
}
// endregion

// region: para
function para(s: Para, entorno: Entorno | null): Valor | undefined {
  const desde = comoEntero(evaluar(s.desde, entorno));
  const hasta = comoEntero(evaluar(s.hasta, entorno));
  for (let vuelta = desde; vuelta < hasta; vuelta += 1n) {
    gasta(1, s.sitio);
    const celda = { valor: vuelta };
    const dentro = { nombre: s.nombre, celda, fuera: entorno };
    const devuelto = bloque(s.cuerpo, dentro);
    if (devuelto !== undefined) return devuelto;
  }
  return undefined;
}
// endregion

// region: nativas
function enTexto(valor: Valor): string {
  if (valor === true) return 'cierto';
  if (valor === false) return 'falso';
  if (typeof valor !== 'number' || Number.isFinite(valor))
    return String(valor);
  if (Number.isNaN(valor)) return 'nan';
  return valor > 0 ? 'inf' : '-inf';
}

const NATIVAS: Record<string, Nativa> = {
  escribe: ([linea], sitio) => {
    gasta(coste(bytes(String(linea))), sitio);
    cuenta.escribe(String(linea));
    return null;
  },
  texto: ([valor = null]) => enTexto(valor),
  raiz: ([x]) => Math.sqrt(Number(x)),
  suelo: ([x]) => Math.floor(Number(x)),
  num: ([n]) => Number(n),
  ent: ([x], sitio) => {
    const entero = Math.trunc(Number(x));
    if (entero >= -(2 ** 63) && entero < 2 ** 63) return BigInt(entero);
    throw new Fallo('conversion-invalida', sitio);
  },
  abs: ([a = null], sitio) => {
    if (typeof a !== 'bigint') return Math.abs(Number(a));
    return a < 0n ? siCabe(-a, sitio) : a;
  },
  min: ([a = null, b = null]) => {
    if (typeof a === 'bigint' && typeof b === 'bigint')
      return a < b ? a : b;
    return Math.min(Number(a), Number(b));
  },
  max: ([a = null, b = null]) => {
    if (typeof a === 'bigint' && typeof b === 'bigint')
      return a > b ? a : b;
    return Math.max(Number(a), Number(b));
  },
};
// endregion

// region: cargar
/** Da valor a cada declaración, en orden. Devuelve el entorno final. */
export function cargar(
  programa: Declaracion[],
  constantes: Record<string, Valor>,
): Entorno | null {
  let entorno: Entorno | null = null;
  const deFuera = { ...NATIVAS, ...constantes };
  for (const [nombre, valor] of Object.entries(deFuera))
    entorno = { nombre, celda: { valor }, fuera: entorno };
  for (const { nombre, valor } of programa) {
    const celda = { valor: evaluar(valor, entorno) };
    entorno = { nombre, celda, fuera: entorno };
  }
  return entorno;
}
// endregion
