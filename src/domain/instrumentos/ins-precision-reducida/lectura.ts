/** Lo que se deduce del estado: los grupos, sus escalas y en qué se convierte cada valor. */
import { redondearDecimal } from '../../numeros/decimal.ts';
import {
  bfloat16,
  binary16,
  bitsDe,
  e4m3,
  e5m2,
  exponenteMenor,
  ordenInfinito,
  redondear,
  valorDeOrden,
} from '../../numeros/formato.ts';
import type { Formato } from '../../numeros/formato.ts';
import {
  CERO,
  absoluto,
  comparar,
  deClave,
  dividir,
  escribir,
  multiplicar,
  negar,
  potenciaDeDos,
  racional,
  restar,
} from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';

export const FORMATOS = ['binary16', 'bfloat16', 'e5m2', 'e4m3'] as const;
export type NombreDeFormato = (typeof FORMATOS)[number];

const LOS_FORMATOS: Readonly<Record<NombreDeFormato, Formato>> = { binary16, bfloat16, e5m2, e4m3 };
const COMO_SE_LLAMAN: Readonly<Record<NombreDeFormato, string>> = {
  binary16: 'binary16',
  bfloat16: 'bfloat16',
  e5m2: 'E5M2',
  e4m3: 'E4M3',
};

export interface Estado {
  readonly formato: NombreDeFormato;
  /** Antes de guardar, cada grupo se divide entre un número que lleva su mayor valor al límite del formato. */
  readonly escalar: boolean;
  readonly deCuantos: number;
  /** Los valores escritos, exactos («1/2»). */
  readonly valores: readonly string[];
  /** Pasos dados. Cuáles son sale de los grupos. */
  readonly hechos: number;
  /** Lo que ya está en la memoria, en el mismo orden que los valores. */
  readonly guardados: readonly Patron[];
}

/** Los bits de un número: el signo y los demás, leídos como un entero y escritos en decimal. */
export interface Patron {
  readonly negativo: boolean;
  readonly orden: string;
}

export const CUANTOS = { minimo: 2, maximo: 16 } as const;

/** Seis cifras, las mismas que escribe `printf` si nadie le pide otra cosa. */
export const legible = (valor: Racional): string => escribir(redondearDecimal(valor, 6), 12);
export const llamar = ({ formato }: Pick<Estado, 'formato'>): string => COMO_SE_LLAMAN[formato];
export const formatoDe = ({ formato }: Pick<Estado, 'formato'>): Formato => LOS_FORMATOS[formato];

export function mayorDe(estado: Pick<Estado, 'formato'>): Racional {
  const formato = formatoDe(estado);
  return valorDeOrden(formato, ordenInfinito(formato) - 1n) ?? CERO;
}

export const escritoDe = ({ valores }: Estado, lugar: number): Racional => deClave(valores[lugar] ?? '0/1');

/** Los lugares de los valores que van en cada grupo. */
export function gruposDe({ valores, deCuantos }: Estado): readonly (readonly number[])[] {
  const cuantos = Math.ceil(valores.length / deCuantos);
  const lugares = valores.map((_, lugar) => lugar);
  return Array.from({ length: cuantos }, (_, cual) =>
    lugares.slice(cual * deCuantos, (cual + 1) * deCuantos),
  );
}

export const grupoDe = ({ deCuantos }: Estado, lugar: number): number => Math.floor(lugar / deCuantos);

export type Paso =
  /** Buscar la escala de todos los grupos. Es un solo paso para que dos historias con grupos distintos vayan a la par. */
  | { readonly tipo: 'escalas' }
  | { readonly tipo: 'guardar'; readonly lugar: number }
  | { readonly tipo: 'comparar' };

/** Todo lo que hay que hacer, en orden. */
export function pasosDe(estado: Estado): readonly Paso[] {
  if (estado.valores.length === 0) return [];
  const guardar = estado.valores.map((_, lugar): Paso => ({ tipo: 'guardar', lugar }));
  return [{ tipo: 'escalas' }, ...guardar, { tipo: 'comparar' }];
}

export const pasoQueToca = (estado: Estado): Paso | undefined => pasosDe(estado)[estado.hechos];
export const haHecho = (estado: Estado, cual: Paso['tipo']): boolean =>
  pasosDe(estado)
    .slice(0, estado.hechos)
    .some(({ tipo }) => tipo === cual);

export const mayorDelGrupo = (estado: Estado, grupo: number): Racional =>
  (gruposDe(estado)[grupo] ?? [])
    .map((lugar) => absoluto(escritoDe(estado, lugar)))
    .reduce((mayor, valor) => (comparar(valor, mayor) > 0 ? valor : mayor), CERO);

/** Por cuánto se divide el grupo antes de guardarlo. Es 1 si no se escala o si todo son ceros. */
export function escalaDe(estado: Estado, grupo: number): Racional {
  const mayor = mayorDelGrupo(estado, grupo);
  return estado.escalar && mayor.n !== 0n ? dividir(mayor, mayorDe(estado)) : racional(1n);
}

export const divididoDe = (estado: Estado, lugar: number): Racional =>
  dividir(escritoDe(estado, lugar), escalaDe(estado, grupoDe(estado, lugar)));

/** Escribe en la memoria el valor que toca, con su escala ya puesta. */
export function guardar(estado: Estado, lugar: number): Estado {
  const { negativo, orden } = redondear(formatoDe(estado), divididoDe(estado, lugar), 'al-par');
  return { ...estado, guardados: [...estado.guardados, { negativo, orden: String(orden) }] };
}

/** El número del formato que hay guardado, o `null` si no cabía y no es un número. */
export function guardadoDe(estado: Estado, lugar: number): Racional | null {
  const patron = estado.guardados[lugar];
  const valor = patron === undefined ? null : valorDeOrden(formatoDe(estado), BigInt(patron.orden));
  return valor !== null && patron?.negativo === true ? negar(valor) : valor;
}

export function bitsGuardados(estado: Estado, { negativo, orden }: Patron): string {
  const { signo, exponente, fraccion } = bitsDe(formatoDe(estado), negativo, BigInt(orden));
  return `${signo} ${exponente} ${fraccion}`;
}

/** Lo que se lee después: lo guardado por la escala de su grupo. */
export function recuperadoDe(estado: Estado, lugar: number): Racional | null {
  const guardado = guardadoDe(estado, lugar);
  return guardado === null ? null : multiplicar(guardado, escalaDe(estado, grupoDe(estado, lugar)));
}

/** El nombre de lo que se guarda cuando el valor no cabe. */
export function fueraDeRango(estado: Estado, lugar: number): string {
  if (formatoDe(estado).sinInfinitos === true) return '`NaN`';
  return escritoDe(estado, lugar).n < 0n ? '−∞' : '+∞';
}

/** Comparado con lo escrito. Es `null` si lo escrito es cero o si no ha cabido. */
export function errorRelativoDe(estado: Estado, lugar: number): Racional | null {
  const escrito = escritoDe(estado, lugar);
  const recuperado = recuperadoDe(estado, lugar);
  return escrito.n === 0n || recuperado === null
    ? null
    : dividir(absoluto(restar(recuperado, escrito)), absoluto(escrito));
}

export const seQuedaEnCero = (estado: Estado, lugar: number): boolean =>
  escritoDe(estado, lugar).n !== 0n && guardadoDe(estado, lugar)?.n === 0n;

/** Está por debajo del menor número normal, donde ya no hay un error relativo que se pueda prometer. */
export const esPequeno = (estado: Estado, lugar: number): boolean =>
  comparar(absoluto(divididoDe(estado, lugar)), potenciaDeDos(exponenteMenor(formatoDe(estado)))) < 0;

export interface Balance {
  readonly fuera: number;
  readonly ceros: number;
  /** Los demás, con error o sin él. */
  readonly quedan: number;
  /** El que más se equivoca de los que ni se salen ni se quedan en cero. */
  readonly peor: { readonly lugar: number; readonly error: Racional } | null;
}

export function balanceDe(estado: Estado): Balance {
  const lugares = estado.valores.map((_, lugar) => lugar);
  let peor: Balance['peor'] = null;
  for (const lugar of lugares) {
    const error = seQuedaEnCero(estado, lugar) ? null : errorRelativoDe(estado, lugar);
    if (error !== null && error.n !== 0n && (peor === null || comparar(error, peor.error) > 0)) {
      peor = { lugar, error };
    }
  }
  const fuera = lugares.filter((lugar) => guardadoDe(estado, lugar) === null).length;
  const ceros = lugares.filter((lugar) => seQuedaEnCero(estado, lugar)).length;
  return { fuera, ceros, quedan: lugares.length - fuera - ceros, peor };
}

export const porcentaje = (error: Racional): string =>
  `${escribir(redondearDecimal(multiplicar(error, racional(100n)), 3), 12)} %`;
