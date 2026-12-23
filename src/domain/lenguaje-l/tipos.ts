/**
 * Los tipos de L y las funciones que ya vienen puestas.
 */

export const PRIMITIVOS = ['Ent', 'Num', 'Bool', 'Texto', 'Nada'] as const;
export type NombreDePrimitivo = (typeof PRIMITIVOS)[number];

export interface TipoPrimitivo {
  readonly clase: 'primitivo';
  readonly nombre: NombreDePrimitivo;
}
export interface TipoDeFuncion {
  readonly clase: 'funcion';
  readonly parametros: readonly TipoDeL[];
  readonly retorno: TipoDeL;
}
export interface CampoDeTipo {
  readonly nombre: string;
  readonly tipo: TipoDeL;
}
export interface TipoDeEstructura {
  readonly clase: 'estructura';
  /** Dos estructuras son el mismo tipo si es la misma declaración, aunque tengan los mismos campos. */
  readonly numero: number;
  readonly nombre: string;
  readonly campos: readonly CampoDeTipo[];
  /** Si algún campo guarda una función, él mismo o dentro de otra estructura. */
  readonly guardaFunciones: boolean;
}
/** El tipo de lo que ya se ha señalado como error. Encaja con todo, para no volver a quejarse de lo mismo. */
export interface TipoErroneo {
  readonly clase: 'erroneo';
}
export type TipoDeL = TipoPrimitivo | TipoDeFuncion | TipoDeEstructura | TipoErroneo;

const primitivo = (nombre: NombreDePrimitivo): TipoPrimitivo => ({ clase: 'primitivo', nombre });
export const ENT = primitivo('Ent');
export const NUM = primitivo('Num');
export const BOOL = primitivo('Bool');
export const TEXTO = primitivo('Texto');
export const NADA = primitivo('Nada');
export const ERRONEO: TipoErroneo = { clase: 'erroneo' };

export const TIPOS_PRIMITIVOS: ReadonlyMap<string, TipoPrimitivo> = new Map(
  [ENT, NUM, BOOL, TEXTO, NADA].map((tipo) => [tipo.nombre, tipo]),
);

export const estructura = (
  numero: number,
  nombre: string,
  campos: readonly CampoDeTipo[],
): TipoDeEstructura => ({
  clase: 'estructura',
  numero,
  nombre,
  campos,
  guardaFunciones: campos.some(({ tipo }) => guardaFunciones(tipo)),
});

export const esPrimitivo = (tipo: TipoDeL, ...nombres: readonly NombreDePrimitivo[]): boolean =>
  tipo.clase === 'primitivo' && nombres.includes(tipo.nombre);

export const esNumerico = (tipo: TipoDeL): boolean => esPrimitivo(tipo, 'Ent', 'Num');
export const esComparable = (tipo: TipoDeL): boolean => esPrimitivo(tipo, 'Ent', 'Num', 'Bool', 'Texto');

export const guardaFunciones = (tipo: TipoDeL): boolean =>
  tipo.clase === 'funcion' || (tipo.clase === 'estructura' && tipo.guardaFunciones);

/** Si donde se espera un tipo puede ir otro. En L solo si son el mismo, salvo que ya haya un error. */
export function encaja(esperado: TipoDeL, recibido: TipoDeL): boolean {
  if (esperado.clase === 'erroneo' || recibido.clase === 'erroneo') return true;
  if (esperado.clase === 'primitivo') return esPrimitivo(recibido, esperado.nombre);
  if (esperado.clase === 'estructura') {
    return recibido.clase === 'estructura' && esperado.numero === recibido.numero;
  }
  return (
    recibido.clase === 'funcion' &&
    esperado.parametros.length === recibido.parametros.length &&
    esperado.parametros.every((parametro, i) => encaja(parametro, recibido.parametros[i] ?? ERRONEO)) &&
    encaja(esperado.retorno, recibido.retorno)
  );
}

export function escribirTipoDeL(tipo: TipoDeL): string {
  if (tipo.clase === 'erroneo') return '?';
  if (tipo.clase !== 'funcion') return tipo.nombre;
  const parametros = tipo.parametros.map(escribirTipoDeL).join(', ');
  const retorno = esPrimitivo(tipo.retorno, 'Nada') ? '' : ` -> ${escribirTipoDeL(tipo.retorno)}`;
  return `fn(${parametros})${retorno}`;
}

/** En qué lugar está un campo dentro de su estructura, contando desde cero. */
export const lugarDeCampo = ({ campos }: TipoDeEstructura, nombre: string): number =>
  campos.findIndex((campo) => campo.nombre === nombre);

/** El tipo de una expresión que el comprobador ya ha visto que es una estructura. */
export function estructuraDe(tipo: TipoDeL): TipoDeEstructura {
  if (tipo.clase !== 'estructura') throw new TypeError(`${escribirTipoDeL(tipo)} no es una estructura.`);
  return tipo;
}

/** La estructura que declara el anfitrión: una partícula de la simulación «P» con lo que una regla puede tocar. */
export const PARTICULA: TipoDeEstructura = estructura(0, 'Particula', [
  { nombre: 'id', tipo: ENT },
  { nombre: 'x', tipo: NUM },
  { nombre: 'y', tipo: NUM },
  { nombre: 'vx', tipo: NUM },
  { nombre: 'vy', tipo: NUM },
  { nombre: 'edad', tipo: ENT },
]);

/** Las constantes que pone el anfitrión: el radio de las partículas y el lado de la caja. */
export const CONSTANTES_DEL_ANFITRION = ['RADIO', 'LADO'] as const;

/** Las funciones nativas con un solo tipo. Son valores como cualquier otra función. */
export const NATIVAS = ['escribe', 'raiz', 'suelo', 'num', 'ent'] as const;
export type Nativa = (typeof NATIVAS)[number];

const funcion = (parametro: TipoDeL, retorno: TipoDeL): TipoDeFuncion => ({
  clase: 'funcion',
  parametros: [parametro],
  retorno,
});
export const TIPO_DE_NATIVA: Readonly<Record<Nativa, TipoDeFuncion>> = {
  escribe: funcion(TEXTO, NADA),
  raiz: funcion(NUM, NUM),
  suelo: funcion(NUM, NUM),
  num: funcion(ENT, NUM),
  ent: funcion(NUM, ENT),
};

/** Las nativas que hacen lo mismo con varios tipos. Al compilar se elige una versión, así que solo se llaman. */
export const SOBRECARGADAS = ['texto', 'abs', 'min', 'max'] as const;
export type Sobrecargada = (typeof SOBRECARGADAS)[number];

/** Cada versión de una sobrecargada tiene su propio nombre en el código que sale. */
export type VersionDeSobrecargada =
  'texto_e' | 'texto_n' | 'texto_b' | 'texto_t' | 'abs_e' | 'abs_n' | 'min_e' | 'min_n' | 'max_e' | 'max_n';
/** Lo que de verdad se ejecuta al llamar a una nativa. */
export type NativaElegida = Nativa | VersionDeSobrecargada;

interface Version {
  readonly nombre: VersionDeSobrecargada;
  readonly parametro: TipoPrimitivo;
  readonly retorno: TipoPrimitivo;
}
interface FamiliaDeVersiones {
  readonly argumentos: 1 | 2;
  readonly versiones: readonly Version[];
}
export const VERSIONES: Readonly<Record<Sobrecargada, FamiliaDeVersiones>> = {
  texto: {
    argumentos: 1,
    versiones: [
      { nombre: 'texto_e', parametro: ENT, retorno: TEXTO },
      { nombre: 'texto_n', parametro: NUM, retorno: TEXTO },
      { nombre: 'texto_b', parametro: BOOL, retorno: TEXTO },
      { nombre: 'texto_t', parametro: TEXTO, retorno: TEXTO },
    ],
  },
  abs: {
    argumentos: 1,
    versiones: [
      { nombre: 'abs_e', parametro: ENT, retorno: ENT },
      { nombre: 'abs_n', parametro: NUM, retorno: NUM },
    ],
  },
  min: {
    argumentos: 2,
    versiones: [
      { nombre: 'min_e', parametro: ENT, retorno: ENT },
      { nombre: 'min_n', parametro: NUM, retorno: NUM },
    ],
  },
  max: {
    argumentos: 2,
    versiones: [
      { nombre: 'max_e', parametro: ENT, retorno: ENT },
      { nombre: 'max_n', parametro: NUM, retorno: NUM },
    ],
  },
};

export const comoNativa = (nombre: string): Nativa | null => NATIVAS.find((n) => n === nombre) ?? null;
export const comoSobrecargada = (nombre: string): Sobrecargada | null =>
  SOBRECARGADAS.find((n) => n === nombre) ?? null;
