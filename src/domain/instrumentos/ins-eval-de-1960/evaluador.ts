/**
 * El `eval` de 1960, paso a paso. Al calcular va apuntando cómo están la lista de parejas y lo que hay a medias, y el
 * motor solo tiene que ir pasando de un apunte al siguiente.
 */
import { NIL, VERDAD, cons, elementos, esAtomo, iguales, leer, lista, seLee } from './expresion.ts';
import type { Expresion, Par } from './expresion.ts';

/** Qué lista usa una función al ejecutarse: la de quien la llama, o la de donde se escribió. */
export type Regla = 'quien-llama' | 'donde-se-escribe';

/** Un nombre con lo que vale. Cada pareja dice cuál es la siguiente de la lista. */
export interface Pareja {
  readonly numero: number;
  readonly nombre: string;
  readonly valor: Valor;
  readonly siguiente: Pareja | null;
}

/** Una función con la lista que había donde se escribió. */
export interface Funarg {
  readonly funcion: Expresion;
  readonly suya: Pareja | null;
}

export type Valor =
  | { readonly tipo: 'expresion'; readonly expresion: Expresion }
  | { readonly tipo: 'funarg'; readonly funarg: Funarg };

export interface Nivel {
  readonly expresion: Expresion;
  readonly lista: Pareja | null;
}

export type Hecho =
  | { readonly tipo: 'empieza'; readonly expresion: Expresion }
  | { readonly tipo: 'tal-cual'; readonly expresion: Expresion }
  | { readonly tipo: 'se-lleva-la-lista'; readonly funcion: Expresion; readonly desde: number | null }
  | { readonly tipo: 'encuentra'; readonly pareja: Pareja; readonly saltadas: number }
  | { readonly tipo: 'calcula'; readonly expresion: Expresion; readonly valor: Valor }
  | { readonly tipo: 'prueba'; readonly condicion: Expresion; readonly cierta: boolean }
  | {
      readonly tipo: 'entra';
      readonly nombres: readonly string[];
      readonly cuerpo: Expresion;
      readonly conLaSuya: boolean;
    }
  | { readonly tipo: 'sale'; readonly valor: Valor };

export type Fallo =
  | { readonly tipo: 'sin-nombre'; readonly nombre: string }
  | { readonly tipo: 'atomo-sin-partes'; readonly orden: string; readonly atomo: string }
  | { readonly tipo: 'faltan-valores'; readonly nombres: number; readonly valores: number }
  | { readonly tipo: 'no-es-una-funcion'; readonly expresion: Expresion }
  | { readonly tipo: 'mal-escrita'; readonly expresion: Expresion }
  | { readonly tipo: 'ningun-caso' }
  | { readonly tipo: 'demasiado-largo' }
  | { readonly tipo: 'demasiado-grande' };

export interface Apunte {
  readonly hecho: Hecho | { readonly tipo: 'falla'; readonly fallo: Fallo };
  /** Lo que está a medias, lo más reciente al final. */
  readonly pila: readonly Nivel[];
  readonly ultimo: Valor | null;
}

/** Con más pasos o más niveles que estos no se aprende nada nuevo. */
const PASOS = 400;
const NIVELES = 60;
/** Un valor con más átomos no cabe en ninguna página. Si se dobla en cada vuelta, escribirlo entero cuelga el navegador. */
const ATOMOS = 300;

/** Deja de contar en cuanto sabe que se pasa. */
function noCabe(valor: Expresion): boolean {
  const quedan = [valor];
  for (let vistos = 0; vistos <= ATOMOS;) {
    const una = quedan.pop();
    if (una === undefined) return false;
    if (esAtomo(una)) vistos += 1;
    else quedan.push(una.cdr, una.car);
  }
  return true;
}

class SeAcaba extends Error {
  readonly fallo: Fallo;
  constructor(fallo: Fallo) {
    super(fallo.tipo);
    this.fallo = fallo;
  }
}

function acabar(fallo: Fallo): never {
  throw new SeAcaba(fallo);
}

const deExpresion = (expresion: Expresion): Valor => ({ tipo: 'expresion', expresion });
const deVerdad = (si: boolean): Valor => deExpresion(si ? VERDAD : NIL);

/** Una FUNARG escrita como la escribía Lisp 1.5, con su lista resumida. */
export const comoExpresion = (valor: Valor): Expresion =>
  valor.tipo === 'expresion' ? valor.expresion : lista('FUNARG', valor.funarg.funcion);

function parte(cual: 'CAR' | 'CDR', valor: Valor): Valor {
  const e = comoExpresion(valor);
  if (esAtomo(e)) return acabar({ tipo: 'atomo-sin-partes', orden: cual, atomo: e });
  return deExpresion(cual === 'CAR' ? e.car : e.cdr);
}

/** Con estas dos no hay que calcular lo que llevan dentro. */
const SIN_CALCULAR: ReadonlySet<Expresion> = new Set(['QUOTE', 'FUNCTION']);

/** Cuántos valores pide cada orden de las que ya vienen hechas. */
const ELEMENTALES: Readonly<Record<string, number>> = { ATOM: 1, EQ: 2, CAR: 1, CDR: 1, CONS: 2 };

function elemental(orden: string, valores: readonly Valor[]): Valor {
  const [primero, segundo] = valores;
  if (primero === undefined) return deVerdad(false);
  const uno = comoExpresion(primero);
  if (orden === 'ATOM') return deVerdad(esAtomo(uno));
  if (orden === 'CAR' || orden === 'CDR') return parte(orden, primero);
  const otro = segundo === undefined ? NIL : comoExpresion(segundo);
  if (orden === 'EQ') return deVerdad(iguales(uno, otro));
  const junta = cons(uno, otro);
  return noCabe(junta) ? acabar({ tipo: 'demasiado-grande' }) : deExpresion(junta);
}

export interface Definicion {
  readonly nombre: string;
  /** El texto de su LAMBDA. */
  readonly funcion: string;
}

export interface Historia {
  readonly alEmpezar: Pareja | null;
  readonly apuntes: readonly Apunte[];
}

/** La lista de la que se parte: las funciones ya definidas y, si alguien los nombra, T y NIL. */
function listaInicial(definiciones: readonly Definicion[], programa: string): Pareja | null {
  const texto = [programa, ...definiciones.map(({ funcion }) => funcion)].join(' ');
  const fijos = [VERDAD, NIL].filter((atomo) =>
    new RegExp(`(?:^|[ ()'])${atomo}(?:$|[ ()])`, 'u').test(texto),
  );
  const parejas: { nombre: string; valor: Valor }[] = fijos.map((atomo) => ({
    nombre: atomo,
    valor: deExpresion(atomo),
  }));
  for (const { nombre, funcion } of definiciones) {
    const leida = leer(funcion);
    if (seLee(leida)) parejas.push({ nombre, valor: deExpresion(leida) });
  }
  return parejas.reduce<Pareja | null>(
    (siguiente, { nombre, valor }, lugar) => ({ numero: lugar + 1, nombre, valor, siguiente }),
    null,
  );
}

export function calcular(
  programa: Expresion,
  definiciones: readonly Definicion[],
  regla: Regla,
  texto: string,
): Historia {
  const alEmpezar = listaInicial(definiciones, texto);
  const apuntes: Apunte[] = [];
  const pila: Nivel[] = [];
  let ultimo: Valor | null = null;
  let numero = alEmpezar?.numero ?? 0;

  /** Con `acabada`, lo de más arriba de la pila se termina con este paso. */
  const apuntar = (hecho: Apunte['hecho'], acabada = false): void => {
    if (apuntes.length >= PASOS) acabar({ tipo: 'demasiado-largo' });
    apuntes.push({ hecho, pila: pila.slice(0, acabada ? -1 : undefined), ultimo });
  };
  const meter = (nivel: Nivel): void => {
    if (pila.length >= NIVELES) acabar({ tipo: 'demasiado-largo' });
    pila.push(nivel);
  };

  const buscar = (nombre: string, desde: Pareja | null): Valor => {
    let saltadas = 0;
    for (let pareja = desde; pareja !== null; pareja = pareja.siguiente) {
      if (pareja.nombre === nombre) {
        ultimo = pareja.valor;
        apuntar({ tipo: 'encuentra', pareja, saltadas });
        return pareja.valor;
      }
      saltadas += 1;
    }
    return acabar({ tipo: 'sin-nombre', nombre });
  };

  const evaluar = (e: Expresion, a: Pareja | null): Valor => {
    if (esAtomo(e)) return buscar(e, a);
    const { car: orden, cdr } = e;
    const [primero] = elementos(cdr);
    if (orden === 'QUOTE' || (orden === 'FUNCTION' && regla === 'quien-llama')) {
      if (primero === undefined) return acabar({ tipo: 'mal-escrita', expresion: e });
      ultimo = deExpresion(primero);
      apuntar({ tipo: 'tal-cual', expresion: primero });
      return ultimo;
    }
    if (orden === 'FUNCTION') {
      if (primero === undefined) return acabar({ tipo: 'mal-escrita', expresion: e });
      ultimo = { tipo: 'funarg', funarg: { funcion: primero, suya: a } };
      apuntar({ tipo: 'se-lleva-la-lista', funcion: primero, desde: a?.numero ?? null });
      return ultimo;
    }
    meter({ expresion: e, lista: a });
    apuntar({ tipo: 'empieza', expresion: e });
    const valor = porDentro(e, a);
    pila.pop();
    return valor;
  };

  /** Lo que se hace con una expresión que ya está en la pila. */
  const porDentro = (e: Par, a: Pareja | null): Valor =>
    e.car === 'COND' ? segunElCaso(elementos(e.cdr), a) : llamar(e.car, elementos(e.cdr), a, e);

  const segunElCaso = (casos: readonly Expresion[], a: Pareja | null): Valor => {
    for (const caso of casos) {
      const [condicion, resultado] = elementos(caso);
      if (condicion === undefined || resultado === undefined)
        return acabar({ tipo: 'mal-escrita', expresion: caso });
      const cierta = comoExpresion(evaluar(condicion, a)) !== NIL;
      apuntar({ tipo: 'prueba', condicion, cierta });
      if (cierta) return evaluar(resultado, a);
    }
    return acabar({ tipo: 'ningun-caso' });
  };

  const llamar = (
    orden: Expresion,
    argumentos: readonly Expresion[],
    a: Pareja | null,
    entera: Expresion,
  ): Valor => {
    const valores = argumentos.map((argumento) => evaluar(argumento, a));
    const pide = esAtomo(orden) ? ELEMENTALES[orden] : undefined;
    if (esAtomo(orden) && pide !== undefined) {
      if (valores.length !== pide)
        return acabar({ tipo: 'faltan-valores', nombres: pide, valores: valores.length });
      ultimo = elemental(orden, valores);
      apuntar({ tipo: 'calcula', expresion: entera, valor: ultimo }, true);
      return ultimo;
    }
    return aplicar(deExpresion(orden), valores, a, false);
  };

  const aplicar = (f: Valor, valores: readonly Valor[], a: Pareja | null, conLaSuya: boolean): Valor => {
    if (f.tipo === 'funarg') return aplicar(deExpresion(f.funarg.funcion), valores, f.funarg.suya, true);
    const { expresion } = f;
    if (esAtomo(expresion)) return aplicar(buscar(expresion, a), valores, a, conLaSuya);
    const [orden, segundo, tercero] = elementos(expresion);
    if (orden === 'LABEL' && segundo !== undefined && esAtomo(segundo) && tercero !== undefined) {
      numero += 1;
      const conSuNombre: Pareja = { numero, nombre: segundo, valor: f, siguiente: a };
      return aplicar(deExpresion(tercero), valores, conSuNombre, conLaSuya);
    }
    if (orden !== 'LAMBDA' || segundo === undefined || tercero === undefined)
      return acabar({ tipo: 'no-es-una-funcion', expresion });
    const nombres = elementos(segundo).filter(esAtomo);
    if (nombres.length !== valores.length)
      return acabar({ tipo: 'faltan-valores', nombres: nombres.length, valores: valores.length });
    let dentro = a;
    for (const [lugar, valor] of valores.entries()) {
      numero += 1;
      dentro = { numero, nombre: nombres[lugar] ?? '', valor, siguiente: dentro };
    }
    meter({ expresion: tercero, lista: dentro });
    apuntar({ tipo: 'entra', nombres, cuerpo: tercero, conLaSuya });
    // El cuerpo ya está en la pila, con la lista nueva.
    const valor =
      esAtomo(tercero) || SIN_CALCULAR.has(tercero.car)
        ? evaluar(tercero, dentro)
        : porDentro(tercero, dentro);
    pila.pop();
    ultimo = valor;
    apuntar({ tipo: 'sale', valor }, true);
    return valor;
  };

  try {
    evaluar(programa, alEmpezar);
  } catch (error) {
    if (!(error instanceof SeAcaba)) throw error;
    apuntes.push({ hecho: { tipo: 'falla', fallo: error.fallo }, pila: [...pila], ultimo });
  }
  return { alEmpezar, apuntes };
}
