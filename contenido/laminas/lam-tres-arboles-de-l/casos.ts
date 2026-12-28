/**
 * La cuenta que hay en cada bandeja en cada caso. Los resultados no se escriben a mano. Los calcula `calcula`, que hace lo
 * mismo que la función del capítulo, también cuando un signo está antes de tiempo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

export type Manera = 'objetos' | 'variante' | 'array';

/** Quién es cada nodo, esté donde esté. `hecha` es el 3 que se pide aparte cuando la suma se deja hecha. */
export type Quien = 'uno' | 'dos' | 'mas' | 'tres' | 'cuatro' | 'menos' | 'por' | 'hecha';

export interface Numero {
  readonly quien: Quien;
  readonly vale: number;
}
export interface Signo {
  readonly quien: Quien;
  readonly signo: '+' | '−' | '*';
  /** El sitio de su lado izquierdo en el array. El derecho es siempre el de justo antes. */
  readonly izquierda: number;
}
export type Nodo = Numero | Signo;
/** En el orden del array: los dos lados de un signo van antes que él. */
export type Cuenta = readonly Nodo[];

export const esSigno = (nodo: Nodo): nodo is Signo => 'signo' in nodo;
export const dice = (nodo: Nodo): string => (esSigno(nodo) ? nodo.signo : String(nodo.vale));

/** `(1 + 2) * (3 - 4)`, como la guarda `ocupa.cpp`. */
export const CUENTA: Cuenta = [
  { quien: 'uno', vale: 1 },
  { quien: 'dos', vale: 2 },
  { quien: 'mas', signo: '+', izquierda: 0 },
  { quien: 'tres', vale: 3 },
  { quien: 'cuatro', vale: 4 },
  { quien: 'menos', signo: '−', izquierda: 3 },
  { quien: 'por', signo: '*', izquierda: 2 },
];

const opera = (signo: Signo['signo'], a: number, b: number): number =>
  signo === '+' ? a + b : signo === '−' ? a - b : a * b;

/** Del primero al último, dejando cada resultado apuntado. Lo que todavía no está es `NaN`. */
export function calcula(cuenta: Cuenta): readonly number[] {
  const salen: number[] = [];
  cuenta.forEach((nodo, i) => {
    const en = (sitio: number): number => salen[sitio] ?? Number.NaN;
    salen.push(esSigno(nodo) ? opera(nodo.signo, en(nodo.izquierda), en(i - 1)) : nodo.vale);
  });
  return salen;
}

/** Los dos lados de un signo, primero el izquierdo. */
export const ladosDe = (cuenta: Cuenta, nodo: Nodo): readonly Nodo[] =>
  esSigno(nodo)
    ? [cuenta[nodo.izquierda], cuenta[cuenta.indexOf(nodo) - 1]].flatMap((lado) => lado ?? [])
    : [];

export interface Estado {
  /** Casi siempre es la misma en las tres. */
  readonly cuentas: Readonly<Record<Manera, Cuenta>>;
  /** Lo que lleva averiguado cada nodo de un árbol, en un letrero encima. */
  readonly saben: Readonly<Partial<Record<Manera, Readonly<Partial<Record<Quien, string>>>>>>;
  /** Cuántos resultados hay ya escritos en el otro array. */
  readonly apuntados: number;
  /** Las que se acaban de leer de un archivo y han caído en otro sitio de la memoria. */
  readonly mudadas: readonly Manera[];
  /** El nodo con `std::variant` que se lee como un signo sin serlo: sus bytes sin usar parecen dos direcciones. */
  readonly tomadoPorSigno?: Quien;
  /** El principio del nombre de lo que se enciende. */
  readonly luces: readonly string[];
}

const con = (cuentas: Partial<Estado['cuentas']>, mas: Partial<Omit<Estado, 'cuentas'>> = {}): Estado => ({
  cuentas: { objetos: CUENTA, variante: CUENTA, array: CUENTA, ...cuentas },
  saben: {},
  apuntados: CUENTA.length,
  mudadas: [],
  luces: [],
  ...mas,
});
export const REPOSO: Estado = con({});

/** El 1 + 2 se deja hecho. En el array sobran dos sitios, y lo de detrás se corre y se corrige. */
const conLaSumaHecha = (quien: Quien): Cuenta => [
  { quien, vale: 3 },
  { quien: 'tres', vale: 3 },
  { quien: 'cuatro', vale: 4 },
  { quien: 'menos', signo: '−', izquierda: 1 },
  { quien: 'por', signo: '*', izquierda: 0 },
];
/** Con objetos es otro número, que se pide aparte. En las otras dos es el mismo nodo, que deja de ser un signo. */
const [OTRO_OBJETO, EL_MISMO_NODO] = [conLaSumaHecha('hecha'), conLaSumaHecha('mas')];

/** Un 5 donde había un 4. */
const CON_UN_CINCO: Cuenta = CUENTA.map((nodo) => (nodo.quien === 'cuatro' ? { ...nodo, vale: 5 } : nodo));

/** El signo más, delante de su lado derecho. La multiplicación sabe dónde está, y nadie nota nada. */
const ANTES_DE_TIEMPO: Cuenta = [
  { quien: 'uno', vale: 1 },
  { quien: 'mas', signo: '+', izquierda: 0 },
  { quien: 'dos', vale: 2 },
  { quien: 'tres', vale: 3 },
  { quien: 'cuatro', vale: 4 },
  { quien: 'menos', signo: '−', izquierda: 3 },
  { quien: 'por', signo: '*', izquierda: 1 },
];

/** `1 + 2 + 3 + 4`. Cada signo tiene a su izquierda todo lo de antes. */
const SOLO_SUMAS: Cuenta = [
  { quien: 'uno', vale: 1 },
  { quien: 'dos', vale: 2 },
  { quien: 'mas', signo: '+', izquierda: 0 },
  { quien: 'tres', vale: 3 },
  { quien: 'menos', signo: '+', izquierda: 2 },
  { quien: 'cuatro', vale: 4 },
  { quien: 'por', signo: '+', izquierda: 4 },
];
/** Si a la derecha de cada signo hay siempre un número. Entonces el árbol tiene un piso más. */
export const vaEnFila = (cuenta: Cuenta): boolean =>
  cuenta.every((nodo) =>
    ladosDe(cuenta, nodo)
      .slice(1)
      .every((derecho) => !esSigno(derecho)),
  );

/** Los 8 primeros bytes de una suma, leídos como un `double`: el signo más y siete a cero. Lo dice `union.cpp`. */
export const LEIDO_COMO_NUMERO = '2.1e-322';

const preguntando = (saben: Partial<Record<Quien, string>>, luces: readonly string[]): Estado =>
  con({}, { saben: { objetos: saben }, luces });

export const estadoDelPaso = pasosDe<Estado>({
  'de-llamada-en-llamada': [
    preguntando({ por: '? * ?' }, ['objetos-por-']),
    preguntando({ por: '? * ?', mas: '? + ?' }, [
      'objetos-hilo-por-izquierda',
      'objetos-mas-',
      'tabla-mas',
      'tabla-de-binaria',
    ]),
    preguntando({ por: '? * ?', mas: '1 + ?', uno: '1' }, ['objetos-hilo-mas-izquierda', 'objetos-uno-']),
    preguntando({ por: '? * ?', mas: '1 + 2', dos: '2' }, ['objetos-hilo-mas-derecha', 'objetos-dos-']),
    preguntando({ por: '3 * ?', menos: '? − ?' }, ['objetos-hilo-por-', 'objetos-por-', 'objetos-menos-']),
    preguntando({ por: '3 * −1 = −3' }, ['objetos-por-']),
  ],
  'de-izquierda-a-derecha': [
    { apuntados: 2, luces: ['array-uno-', 'array-dos-', 'resultado-0', 'resultado-1'] },
    { apuntados: 3, luces: ['array-mas-', 'array-hilo-mas', 'resultado-0', 'resultado-1', 'resultado-2'] },
    {
      apuntados: 6,
      luces: ['array-tres-', 'array-cuatro-', 'array-menos-', 'resultado-3', 'resultado-4', 'resultado-5'],
    },
    { apuntados: 7, luces: ['array-por-', 'array-hilo-por', 'resultado-2', 'resultado-5', 'resultado-6'] },
  ].map((mas) => con({}, mas)),
  'todo-sumas': [
    con(
      { objetos: SOLO_SUMAS, variante: SOLO_SUMAS, array: SOLO_SUMAS },
      {
        saben: { objetos: { por: '? + ?', menos: '? + ?', mas: '? + ?' } },
        apuntados: 0,
        luces: ['objetos-por-', 'objetos-menos-', 'objetos-mas-', 'objetos-hilo-'],
      },
    ),
    con(
      { objetos: SOLO_SUMAS, variante: SOLO_SUMAS, array: SOLO_SUMAS },
      { luces: ['array-hilo-', 'array-mas-', 'array-menos-', 'array-por-', 'resultado-6'] },
    ),
  ],
  'la-suma-ya-hecha': [
    con({ objetos: OTRO_OBJETO }, { luces: ['objetos-hecha-', 'objetos-hilo-por-izquierda'] }),
    con({ objetos: OTRO_OBJETO, variante: EL_MISMO_NODO }, { luces: ['variante-mas-'] }),
    con(
      { objetos: OTRO_OBJETO, variante: EL_MISMO_NODO, array: EL_MISMO_NODO },
      { luces: ['array-menos-', 'array-por-', 'array-hilo-'] },
    ),
  ],
  'otro-numero': [
    con({ objetos: CON_UN_CINCO, variante: CON_UN_CINCO }, { luces: ['objetos-cuatro-'] }),
    con(
      { objetos: CON_UN_CINCO, variante: CON_UN_CINCO, array: CON_UN_CINCO },
      { luces: ['array-cuatro-', 'resultado-4', 'resultado-5', 'resultado-6'] },
    ),
  ],
  'leido-otro-dia': [
    con({}, { mudadas: ['objetos'], luces: ['objetos-hilo-'] }),
    con({}, { mudadas: ['objetos', 'array'], luces: ['array-hilo-mas', 'array-mas-'] }),
  ],
  'sin-mirar-la-marca': [
    con({}, { saben: { variante: { uno: '1' } }, luces: ['variante-uno-0', 'variante-uno-3-marca'] }),
    con({}, { tomadoPorSigno: 'uno', luces: ['variante-uno-1', 'variante-uno-2', 'perdido-'] }),
    con({}, { saben: { variante: { mas: LEIDO_COMO_NUMERO } }, luces: ['variante-mas-0'] }),
  ],
  'el-signo-antes-de-tiempo': [
    con({ array: ANTES_DE_TIEMPO }, { apuntados: 2, luces: ['array-mas-', 'resultado-0', 'resultado-1'] }),
    con(
      { array: ANTES_DE_TIEMPO },
      { luces: ['array-por-', 'array-hilo-por', 'resultado-1', 'resultado-5', 'resultado-6'] },
    ),
  ],
}) satisfies EstadoDelPaso<Estado>;
