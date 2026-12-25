/** Qué se ve de una comparación: lo que ha salido de cada pareja de bytes, cuál está abierta y para qué es cada bit. */
import { resultadoDeMemcmp } from '#dominio/instrumentos/ins-bytes-de-un-valor/instrumento.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-bytes-de-un-valor/instrumento.ts';
import { MIDE, papelDelBit, TIPOS } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';
import type { IdTipo, PapelDeUnBit } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';

export interface Pareja {
  /** Lo que ha salido al compararla. Vacío, si `memcmp` no ha llegado. */
  readonly dice: '=' | '<' | '>' | '';
  /** Si es la que va a mirar ahora, o la última que ha mirado. */
  readonly seMira: boolean;
}

const laQueMira = (estado: Estado): number =>
  resultadoDeMemcmp(estado) === null ? estado.mirados : estado.mirados - 1;

export function parejas(estado: Estado): readonly Pareja[] {
  const { tipo, a, b, mirados } = estado;
  const aqui = laQueMira(estado);
  return Array.from({ length: TIPOS[tipo].mide }, (_, byte) => {
    const resta = (a[byte] ?? 0) - (b[byte] ?? 0);
    const sale = resta === 0 ? '=' : resta < 0 ? '<' : '>';
    return { dice: byte < mirados ? sale : '', seMira: byte === aqui };
  });
}

/** La que se ve bit a bit. Al cambiar un bit la comparación vuelve a empezar, pero se sigue viendo la que se ha tocado. */
export function parejaAbierta(estado: Estado, sucesos: readonly Suceso[]): number {
  const tocado = sucesos.find((suceso) => suceso.tipo === 'bit');
  return tocado === undefined ? laQueMira(estado) : tocado.byte;
}

export interface Tramo {
  readonly papel: PapelDeUnBit;
  readonly cuantos: number;
}

/** Los ocho bits de un byte, del que más pesa al que menos, juntos los que sirven para lo mismo. */
export function tramosDelByte(tipo: IdTipo, byte: number): readonly Tramo[] {
  const tramos: Tramo[] = [];
  for (const bit of [7, 6, 5, 4, 3, 2, 1, 0]) {
    const papel = papelDelBit(tipo, byte, bit);
    const ultimo = tramos.at(-1);
    if (ultimo?.papel === papel) tramos.splice(-1, 1, { papel, cuantos: ultimo.cuantos + 1 });
    else tramos.push({ papel, cuantos: 1 });
  }
  return tramos;
}

export interface Rotulo {
  readonly texto: string;
  readonly desde: number;
  readonly cuantos: number;
}

/** Encima de cada byte va su número. En una `struct`, de qué miembro es, o que no es de ninguno. */
export function rotulosDeLosBytes(tipo: IdTipo): readonly Rotulo[] {
  const { mide, miembros } = TIPOS[tipo];
  if (miembros.every(({ nombre }) => nombre === '')) {
    return Array.from({ length: mide }, (_, byte) => ({ texto: String(byte), desde: byte, cuantos: 1 }));
  }
  const rotulos: Rotulo[] = [];
  let libre = 0;
  const rellenarHasta = (byte: number): void => {
    if (byte > libre) rotulos.push({ texto: 'relleno', desde: libre, cuantos: byte - libre });
    libre = byte;
  };
  for (const { nombre, escalar, empieza } of miembros) {
    rellenarHasta(empieza);
    rotulos.push({ texto: nombre, desde: empieza, cuantos: MIDE[escalar] });
    libre = empieza + MIDE[escalar];
  }
  rellenarHasta(mide);
  return rotulos;
}
