/** Qué se escribe en cada renglón, qué bits han cambiado, cuáles se corren y qué byte le pide prestado al siguiente. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { idDeByte, idDeRenglon, valoresDe } from '#dominio/instrumentos/ins-truco-de-bits/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-truco-de-bits/motor.ts';
import { byteDe, enHexadecimal, operacionesDe } from '#dominio/instrumentos/ins-truco-de-bits/trucos.ts';

export interface Bit {
  /** Contado desde la derecha. */
  readonly bit: number;
  readonly uno: boolean;
  /** Es distinto en el renglón con el que se compara. */
  readonly cambia: boolean;
}

export interface Octeto {
  readonly cual: number;
  readonly id: IdPieza;
  readonly bits: readonly Bit[];
  /** Le ha pedido un 1 al de su izquierda para poder restar. */
  readonly pide: boolean;
}

/** Un 1 que se copia: sale de la casilla `desde` y llega a la `hasta`, contadas desde la izquierda. */
export interface Copia {
  readonly bit: number;
  readonly desde: Casilla;
  readonly hasta: Casilla;
}
/** Hasta una casilla hay tantos bits y tantos huecos entre bytes. */
export interface Casilla {
  readonly bits: number;
  readonly huecos: number;
}

export interface Renglon {
  readonly lugar: number;
  readonly id: IdPieza;
  readonly formula: string;
  /** `null` si todavía no se ha calculado. */
  readonly escrito: { readonly hexadecimal: string; readonly octetos: readonly Octeto[] } | null;
  readonly copias: readonly Copia[];
}

export const BYTES = [3, 2, 1, 0] as const;
const OCHO = [7, 6, 5, 4, 3, 2, 1, 0] as const;

const es1 = (valor: number, bit: number): boolean => ((valor >>> bit) & 1) === 1;

const casillaDe = (bit: number): Casilla => ({ bits: 31 - bit, huecos: 3 - Math.floor(bit / 8) });

/** Los bytes que se quedan sin nada que restar. El que presta uno tiene uno menos. */
export function pidenPrestado(palabra: number): readonly number[] {
  const piden: number[] = [];
  for (const cual of [0, 1, 2, 3]) {
    const presta = piden.includes(cual - 1) ? 1 : 0;
    if (byteDe(palabra, cual) < 1 + presta) piden.push(cual);
  }
  return piden;
}

const copiasDe = (valor: number, sitios: number): readonly Copia[] =>
  Array.from({ length: 32 }, (_, bit) => bit)
    .filter((bit) => bit >= sitios && es1(valor, bit))
    .map((bit) => ({ bit, desde: casillaDe(bit), hasta: casillaDe(bit - sitios) }));

/** Todos los renglones que va a tener el truco, también los que faltan. */
export function renglonesDe(estado: Estado): readonly Renglon[] {
  const valores = valoresDe(estado);
  const operaciones = operacionesDe(estado.truco);
  return [null, ...operaciones].map((operacion, lugar) => {
    const valor = valores[lugar];
    const antes = valores[operacion?.contra ?? 0] ?? 0;
    const piden = operacion?.porBytes === true ? pidenPrestado(estado.palabra) : [];
    return {
      lugar,
      id: idDeRenglon(lugar),
      formula: operacion?.formula ?? 'x',
      escrito:
        valor === undefined
          ? null
          : {
              hexadecimal: enHexadecimal(valor),
              octetos: BYTES.map((cual) => ({
                cual,
                id: idDeByte(lugar, cual),
                pide: cual < 3 && piden.includes(cual),
                bits: OCHO.map((suyo) => {
                  const bit = 8 * cual + suyo;
                  return { bit, uno: es1(valor, bit), cambia: es1(valor, bit) !== es1(antes, bit) };
                }),
              })),
            },
      copias: valor === undefined || operacion?.sitios === undefined ? [] : copiasDe(antes, operacion.sitios),
    };
  });
}
