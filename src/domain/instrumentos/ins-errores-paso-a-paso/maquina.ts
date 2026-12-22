/**
 * Ejecuta un programa llevando dos cuentas a la vez.
 *
 * Una es la de C: qué objetos ha creado cada `malloc`, cuánto miden, cuáles han terminado y qué bytes
 * se han escrito en cada uno. Con ella se sabe en qué instrucción se comete cada falta. La otra es la
 * memoria de verdad, tal como la deja glibc, que es quien decide si el programa se entera, cuándo y con
 * qué mensaje. Los errores de memoria cuestan de encontrar porque las dos cuentas no coinciden.
 */
import { autorDe, copiarTexto, leerTexto, liberar, montonVacio, octetosDe, pedir } from './glibc.ts';
import type { Entorno, Fin, Hecho, Monton } from './glibc.ts';
import type { Instruccion, Programa } from './programa.ts';

/** Lo que creó un `malloc`. Con dos `malloc` en la misma dirección hay dos objetos. */
export interface Objeto {
  readonly id: number;
  /** El puntero que lo recibió. */
  readonly variable: string;
  readonly en: number;
  readonly bytes: number;
  /** Pasos en los que se pidió y se liberó. */
  readonly nace: number;
  readonly muere: number | null;
  /** Cuáles de sus bytes ha escrito el programa, contados desde el principio del objeto. */
  readonly escritos: ReadonlySet<number>;
}

/** Un puntero recuerda la dirección. El objeto del que salió no está en la memoria: lo sabe la cuenta de C. */
export interface Puntero {
  readonly en: number;
  readonly objeto: number;
}

export type ClaseDeFalta =
  | 'escribe-fuera'
  | 'lee-fuera'
  | 'escribe-tarde'
  | 'lee-tarde'
  | 'libera-otra-vez'
  | 'lee-sin-escribir'
  | 'copia-un-colgante'
  | 'usa-sin-valor';

export interface Falta {
  readonly clase: ClaseDeFalta;
  /** El objeto del que salió el puntero, o `null` si el puntero no tenía valor. */
  readonly objeto: number | null;
  /** A cuántos bytes afecta; 0 si no se llega a tocar ninguno. */
  readonly bytes: number;
}

/** Bytes de un objeto vivo que ha alcanzado una instrucción que no iba con él. */
export interface Ajeno {
  readonly objeto: number;
  readonly bytes: number;
}

export interface Estado {
  /** Cuántas instrucciones se han ejecutado, contando esta. */
  readonly paso: number;
  readonly monton: Monton;
  readonly punteros: ReadonlyMap<string, Puntero>;
  readonly objetos: readonly Objeto[];
  /** Las faltas que ha cometido la última instrucción según las reglas de C. */
  readonly faltas: readonly Falta[];
  /** A quién más ha alcanzado la última instrucción. En un programa sin errores, a nadie. */
  readonly ajenos: readonly Ajeno[];
  /** Lo que ha hecho el asignador en la última instrucción. */
  readonly hechos: readonly Hecho[];
  /** Los bytes que ha escrito `puts`, o `null` si la última instrucción no imprimía. */
  readonly salida: readonly number[] | null;
  readonly fin: Fin | null;
}

/** Lo que cambia al ejecutar una instrucción. */
type Cambio = Partial<Omit<Estado, 'paso'>>;

const SIN_VALOR: Cambio = {
  faltas: [{ clase: 'usa-sin-valor', objeto: null, bytes: 0 }],
  fin: { clase: 'fuera-del-modelo', motivo: 'el puntero no tiene ningún valor' },
};

const cambiarObjeto = (objetos: readonly Objeto[], id: number, cambio: Partial<Objeto>): readonly Objeto[] =>
  objetos.map((objeto) => (objeto.id === id ? { ...objeto, ...cambio } : objeto));

const vivos = ({ objetos }: Pick<Estado, 'objetos'>): readonly Objeto[] =>
  objetos.filter(({ muere }) => muere === null);

/** Los demás objetos vivos que tienen bytes en ese trozo de la memoria, y cuántos. */
const ajenosEn = (estado: Estado, en: number, bytes: number, propio: number): readonly Ajeno[] =>
  vivos(estado).flatMap((objeto) => {
    const comunes = Math.min(en + bytes, objeto.en + objeto.bytes) - Math.max(en, objeto.en);
    return objeto.id === propio || comunes <= 0 ? [] : [{ objeto: objeto.id, bytes: comunes }];
  });

function crear(estado: Estado, variable: string, bytes: number): Cambio {
  const { monton, direccion, fin, hechos } = pedir(estado.monton, bytes);
  if (direccion === null) return { monton, fin, hechos };
  const objeto: Objeto = {
    id: estado.objetos.length,
    variable,
    en: direccion,
    bytes,
    nace: estado.paso + 1,
    muere: null,
    escritos: new Set(),
  };
  return {
    monton,
    hechos,
    ajenos: ajenosEn(estado, direccion, bytes, objeto.id),
    objetos: [...estado.objetos, objeto],
    punteros: new Map(estado.punteros).set(variable, { en: direccion, objeto: objeto.id }),
  };
}

function soltar(estado: Estado, puntero: Puntero, objeto: Objeto): Cambio {
  const { monton, fin, hechos } = liberar(estado.monton, puntero.en);
  const repetida = objeto.muere !== null;
  return {
    monton,
    fin,
    hechos,
    faltas: repetida ? [{ clase: 'libera-otra-vez', objeto: objeto.id, bytes: 0 }] : [],
    ajenos: fin === null ? ajenosEn(estado, objeto.en, objeto.bytes, objeto.id) : [],
    objetos: repetida ? estado.objetos : cambiarObjeto(estado.objetos, objeto.id, { muere: estado.paso + 1 }),
  };
}

function escribir(estado: Estado, puntero: Puntero, objeto: Objeto, texto: string): Cambio {
  const cuantos = octetosDe(texto).length;
  const monton = copiarTexto(estado.monton, puntero.en, texto, estado.paso + 1);
  const ajenos = ajenosEn(estado, puntero.en, cuantos, objeto.id);
  if (objeto.muere !== null) {
    return { monton, ajenos, faltas: [{ clase: 'escribe-tarde', objeto: objeto.id, bytes: cuantos }] };
  }
  const dentro = Math.min(cuantos, objeto.bytes);
  const escritos = new Set(objeto.escritos);
  for (let byte = 0; byte < dentro; byte++) escritos.add(byte);
  return {
    monton,
    ajenos,
    objetos: cambiarObjeto(estado.objetos, objeto.id, { escritos }),
    faltas: cuantos > dentro ? [{ clase: 'escribe-fuera', objeto: objeto.id, bytes: cuantos - dentro }] : [],
  };
}

/**
 * ¿Lo escribió alguna instrucción después de nacer el objeto? Si no fue a través de su propio puntero, la
 * falta la cometió ella, y quien lee ahora solo se la encuentra.
 */
function loHaPisadoOtro(monton: Monton, objeto: Objeto, byte: number): boolean {
  const autor = autorDe(monton, objeto.en + byte);
  return typeof autor === 'number' && autor > objeto.nace;
}

function leer(estado: Estado, puntero: Puntero, objeto: Objeto): Cambio {
  const { bytes: salida } = leerTexto(estado.monton, puntero.en);
  const cuantos = salida.length + 1;
  const ajenos = ajenosEn(estado, puntero.en, cuantos, objeto.id);
  if (objeto.muere !== null) {
    return { salida, ajenos, faltas: [{ clase: 'lee-tarde', objeto: objeto.id, bytes: cuantos }] };
  }
  const dentro = Math.min(cuantos, objeto.bytes);
  const sinEscribir = Array.from({ length: dentro }, (_, byte) => byte).filter(
    (byte) => !objeto.escritos.has(byte) && !loHaPisadoOtro(estado.monton, objeto, byte),
  ).length;
  const faltas: Falta[] = [];
  if (sinEscribir > 0) faltas.push({ clase: 'lee-sin-escribir', objeto: objeto.id, bytes: sinEscribir });
  if (cuantos > dentro) faltas.push({ clase: 'lee-fuera', objeto: objeto.id, bytes: cuantos - dentro });
  return { salida, ajenos, faltas };
}

function copiarPuntero(estado: Estado, en: string, puntero: Puntero, objeto: Objeto): Cambio {
  return {
    punteros: new Map(estado.punteros).set(en, puntero),
    faltas: objeto.muere === null ? [] : [{ clase: 'copia-un-colgante', objeto: objeto.id, bytes: 0 }],
  };
}

function cambioDe(estado: Estado, instruccion: Instruccion): Cambio {
  if (instruccion.clase === 'pedir') return crear(estado, instruccion.en, instruccion.bytes);
  const usado =
    instruccion.clase === 'copiar'
      ? instruccion.en
      : instruccion.clase === 'apuntar'
        ? instruccion.a
        : instruccion.que;
  const puntero = estado.punteros.get(usado);
  const objeto = puntero === undefined ? undefined : estado.objetos[puntero.objeto];
  if (puntero === undefined || objeto === undefined) return SIN_VALOR;
  switch (instruccion.clase) {
    case 'liberar':
      return soltar(estado, puntero, objeto);
    case 'copiar':
      return escribir(estado, puntero, objeto, instruccion.texto);
    case 'imprimir':
      return leer(estado, puntero, objeto);
    case 'apuntar':
      return copiarPuntero(estado, instruccion.en, puntero, objeto);
  }
}

export function estadoInicial(entorno: Entorno): Estado {
  return {
    paso: 0,
    monton: montonVacio(entorno),
    punteros: new Map(),
    objetos: [],
    faltas: [],
    ajenos: [],
    hechos: [],
    salida: null,
    fin: null,
  };
}

export function avanzar(estado: Estado, instruccion: Instruccion): Estado {
  return {
    ...estado,
    faltas: [],
    ajenos: [],
    hechos: [],
    salida: null,
    ...cambioDe(estado, instruccion),
    paso: estado.paso + 1,
  };
}

/** Todos los estados por los que pasa, del inicial al último. Si glibc para el programa, ahí se queda. */
export function ejecutar(programa: Programa, entorno: Entorno): readonly Estado[] {
  let estado = estadoInicial(entorno);
  const estados = [estado];
  for (const instruccion of programa) {
    estado = avanzar(estado, instruccion);
    estados.push(estado);
    if (estado.fin !== null) break;
  }
  return estados;
}

/**
 * En qué paso dejó de haber garantías. Leer bytes que nadie ha escrito da un valor cualquiera, y con eso
 * solo no se pierden las de los demás objetos.
 */
export const rotura = (estados: readonly Estado[]): number | null =>
  estados.find(({ faltas }) => faltas.some(({ clase }) => clase !== 'lee-sin-escribir'))?.paso ?? null;

/** En qué paso se cometió la primera falta y en cuál se dio cuenta alguien. */
export function balance(estados: readonly Estado[]): {
  readonly falta: number | null;
  readonly sintoma: number | null;
} {
  const falta = estados.find(({ faltas }) => faltas.length > 0)?.paso ?? null;
  const sintoma = estados.find(({ fin }) => fin !== null && fin.clase !== 'fuera-del-modelo')?.paso ?? null;
  return { falta, sintoma };
}

/** Los objetos vivos a los que ya no lleva ningún puntero. */
export function perdidos(estado: Estado): readonly Objeto[] {
  const alcanzados = new Set([...estado.punteros.values()].map(({ objeto }) => objeto));
  return vivos(estado).filter(({ id }) => !alcanzados.has(id));
}

/** Las parejas de objetos vivos que tienen algún byte en común. En un programa sin errores no hay ninguna. */
export function comparten(estado: Estado): readonly (readonly [Objeto, Objeto])[] {
  const todos = vivos(estado);
  return todos.flatMap((uno, i) =>
    todos
      .slice(i + 1)
      .filter((otro) => uno.en < otro.en + otro.bytes && otro.en < uno.en + uno.bytes)
      .map((otro) => [uno, otro] as const),
  );
}
