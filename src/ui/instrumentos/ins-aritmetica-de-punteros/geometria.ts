/**
 * Dónde va cada cosa: la memoria escrita por filas, como en un volcado, y debajo de cada array un raíl con una parada
 * por cada sitio al que puede llegar un puntero suyo. En la última, la que cae fuera, se puede estar y no leer.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { TAMANOS, bytesHasta } from '#dominio/instrumentos/ins-aritmetica-de-punteros/maquina.ts';
import type {
  ArrayEnMemoria,
  Estado,
  Puntero,
} from '#dominio/instrumentos/ins-aritmetica-de-punteros/maquina.ts';
import {
  idDeArray,
  idDeElemento,
  idDelFinal,
  idDePuntero,
} from '#dominio/instrumentos/ins-aritmetica-de-punteros/textos.ts';

/** Unos bytes seguidos que caben en una fila. */
export interface Trozo {
  readonly byte: number;
  readonly bytes: number;
}

export interface Elemento extends Trozo {
  readonly id: IdPieza;
  readonly valor: string;
  /** Lo está leyendo la última expresión. */
  readonly leido: boolean;
}

export interface ArrayDibujado {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly cuantos: number;
  readonly byte: number;
  readonly elementos: readonly Elemento[];
  readonly final: { readonly id: IdPieza; readonly byte: number };
}

export interface Bandera {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly tipo: string;
  readonly byte: number;
  /** Está en la última parada, donde ya no hay nada suyo que leer. */
  readonly alFinal: boolean;
  /** Si dos señalan el mismo byte, la segunda se escribe por el otro lado. */
  readonly lado: 'derecha' | 'izquierda';
}

/** Los bytes por los que ha pasado un puntero en el último paso. */
export interface Salto extends Trozo {
  readonly puntero: string;
  /** Los que ha recorrido en total. Se escribe en su trozo más largo. */
  readonly total: number | null;
}

/** Donde se ha parado el programa, si ha sido en un sitio. */
export interface Tropiezo {
  readonly byte: number;
  /** No ha llegado a leer: la propia cuenta ya se salía. */
  readonly calculando: boolean;
}

export interface Memoria {
  /** En una hoja muy estrecha son siempre ocho: de eso se encarga la hoja de estilos. */
  readonly porFila: 8 | 16;
  readonly filas: number;
  readonly filasDeOcho: number;
  readonly arrays: readonly ArrayDibujado[];
  /** Bytes que no son de ningún array de los que se ven. */
  readonly ajenos: readonly Trozo[];
  readonly banderas: readonly Bandera[];
  readonly saltos: readonly Salto[];
  readonly tropiezo: Tropiezo | null;
}

/** Hasta aquí, con ocho bytes por fila las casillas son grandes y no hay que bajar mucho. */
const CORTA = 40;

const finDe = (array: ArrayEnMemoria): number => array.base + bytesHasta(array, array.valores.length);

/** De ocho en ocho: así un trozo cabe en una fila, tenga ocho bytes o dieciséis. */
const OCHO = 8;

export function deOchoEnOcho({ byte, bytes }: Trozo): readonly Trozo[] {
  const trozos: Trozo[] = [];
  for (let desde = byte; desde < byte + bytes;) {
    const hasta = Math.min(byte + bytes, (Math.floor(desde / OCHO) + 1) * OCHO);
    trozos.push({ byte: desde, bytes: hasta - desde });
    desde = hasta;
  }
  return trozos;
}

/** Lo que no es de ningún array, desde el principio de la primera fila hasta el final de la última. */
function losAjenos(arrays: readonly ArrayEnMemoria[], bytes: number): readonly Trozo[] {
  const enOrden = arrays.toSorted((uno, otro) => uno.base - otro.base);
  const huecos: Trozo[] = [];
  let desde = 0;
  for (const array of enOrden) {
    if (array.base > desde) huecos.push({ byte: desde, bytes: array.base - desde });
    desde = Math.max(desde, finDe(array));
  }
  if (bytes > desde) huecos.push({ byte: desde, bytes: bytes - desde });
  return huecos.flatMap(deOchoEnOcho);
}

function losSaltos({ punteros }: Estado, anterior: Estado | null): readonly Salto[] {
  return punteros.flatMap(({ nombre, direccion }) => {
    const antes = anterior?.punteros.find((otro) => otro.nombre === nombre)?.direccion ?? direccion;
    const total = Math.abs(direccion - antes);
    const trozos = deOchoEnOcho({ byte: Math.min(antes, direccion), bytes: total });
    const largo = Math.max(...trozos.map(({ bytes }) => bytes));
    const conRotulo = trozos.findIndex(({ bytes }) => bytes === largo);
    return trozos.map((trozo, i) => ({ ...trozo, puntero: nombre, total: i === conRotulo ? total : null }));
  });
}

/** Adónde quería ir `p += 3`, en bytes. Si no cae en ninguna fila dibujada, se queda en el borde. */
function dondeTropieza({ parada, punteros }: Estado, bytes: number): Tropiezo | null {
  const suyo = punteros.find(({ nombre }) => nombre === parada?.punteros[0]);
  if (parada === null || suyo === undefined) return null;
  if (parada.motivo === 'leer-el-final') return { byte: suyo.direccion, calculando: false };
  if (parada.motivo !== 'calcular-fuera') return null;
  const [, signo, cuanto] = /([+-])= (\d+)$/u.exec(parada.expresion) ?? [];
  const pedidos = Number(cuanto) * (signo === '-' ? -1 : 1) * TAMANOS[suyo.sobre.tipo];
  return { byte: Math.min(Math.max(suyo.direccion + pedidos, 0), bytes), calculando: true };
}

const banderaDe = (puntero: Puntero, cual: number, todos: readonly Puntero[]): Bandera => ({
  id: idDePuntero(puntero.nombre),
  nombre: puntero.nombre,
  tipo: puntero.sobre.tipo,
  byte: puntero.direccion,
  alFinal: puntero.indice === puntero.sobre.valores.length,
  lado: todos.findIndex(({ direccion }) => direccion === puntero.direccion) < cual ? 'izquierda' : 'derecha',
});

export function memoriaDe(estado: Estado, anterior: Estado | null): Memoria {
  const { arrays, punteros, cuenta } = estado;
  const final = Math.max(0, ...arrays.map(finDe));
  const porFila = final > CORTA ? 16 : 8;
  // La última parada también necesita una fila, aunque caiga justo donde acaba la anterior.
  const filasDe = (largo: number): number => Math.floor(final / largo) + 1;
  const bytes = filasDe(porFila) * porFila;
  const leido = punteros.find(({ nombre }) => cuenta?.expresion === `*${nombre}`);
  return {
    porFila,
    filas: filasDe(porFila),
    filasDeOcho: filasDe(OCHO),
    arrays: arrays.map((array) => ({
      id: idDeArray(array.nombre),
      nombre: array.nombre,
      cuantos: array.valores.length,
      byte: array.base,
      elementos: array.valores.map((valor, indice) => ({
        id: idDeElemento(array.nombre, indice),
        byte: array.base + bytesHasta(array, indice),
        bytes: TAMANOS[array.tipo],
        valor,
        leido: leido?.sobre.nombre === array.nombre && leido.indice === indice,
      })),
      final: { id: idDelFinal(array.nombre), byte: finDe(array) },
    })),
    ajenos: losAjenos(arrays, bytes),
    banderas: punteros.map(banderaDe),
    saltos: losSaltos(estado, anterior),
    tropiezo: dondeTropieza(estado, bytes),
  };
}
