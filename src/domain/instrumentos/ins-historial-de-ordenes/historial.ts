/**
 * Una lista de órdenes y un número que dice cuántas están hechas, como el `Historial` de `orden.hpp`. Antes de pintar, cada
 * una guarda lo que hace falta para volver: lo que cambia, el lienzo entero o las baldosas que toca.
 */
import { EN_BLANCO, enBaldosas, lasBaldosas, LLENAR, pintar, PINTURAS, PIXELES } from './lienzo.ts';
import type { Color, Lienzo, Pintura } from './lienzo.ts';

export const MODOS = ['cambios', 'copia', 'baldosas'] as const;
export type Modo = (typeof MODOS)[number];

export interface Orden {
  readonly tipo: 'pinta' | 'llena' | 'deshaz' | 'rehaz';
}
export type Accion = Orden | { readonly tipo: 'seguir' };

export interface Configuracion {
  readonly modo: Modo;
  /** Los bytes que puede ocupar el historial, o `null` si no hay tope. */
  readonly tope: number | null;
  readonly guion: readonly Orden[];
}

/** Lo que guarda una orden de cómo estaba el lienzo: qué píxeles, y de qué color eran. */
export interface Guardado {
  readonly sitios: readonly number[];
  readonly colores: readonly Color[];
}

export interface Hecha {
  /** Cuál es, contando desde 1. No se repite aunque se tire. */
  readonly numero: number;
  readonly pintura: Pintura;
  readonly guardado: Guardado;
  readonly bytes: number;
}

export interface Estado {
  readonly modo: Modo;
  readonly tope: number | null;
  readonly pendientes: readonly Orden[];
  readonly lienzo: Lienzo;
  readonly ordenes: readonly Hecha[];
  /** Cuántas de la lista están hechas. Las de detrás se pueden rehacer. */
  readonly hechas: number;
  /** Las que se han pintado en total, y las que se han tirado por pasarse del tope. */
  readonly pintadas: number;
  readonly tiradas: number;
}

export type Suceso =
  | {
      readonly tipo: 'pinta';
      readonly orden: Hecha;
      readonly modo: Modo;
      /** Cuántas deshechas se tiran, y cuántas viejas se van por el tope. */
      readonly sinRehacer: number;
      readonly viejas: readonly Hecha[];
      readonly quedaban: readonly number[];
    }
  | { readonly tipo: 'deshaz' | 'rehaz'; readonly orden: Hecha; readonly quedan: number }
  | { readonly tipo: 'nada-que-deshacer'; readonly tiradas: number }
  | { readonly tipo: 'nada-que-rehacer' }
  | { readonly tipo: 'nada-que-hacer' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

/** Un píxel son cuatro bytes, y su sitio, otros cuatro. */
export const BYTES = 4;

export const iniciar = ({ modo, tope, guion }: Configuracion): Estado => ({
  modo,
  tope,
  pendientes: guion,
  lienzo: EN_BLANCO,
  ordenes: [],
  hechas: 0,
  pintadas: 0,
  tiradas: 0,
});

/** Los píxeles que hay que guardar antes de pintar, según la manera. */
function losQueGuarda(modo: Modo, { sitios }: Pintura): readonly number[] {
  switch (modo) {
    case 'cambios':
      return sitios;
    case 'copia':
      return Array.from({ length: PIXELES }, (_, sitio) => sitio);
    case 'baldosas':
      return enBaldosas(lasBaldosas(sitios));
  }
}

/** Solo quien guarda píxeles sueltos tiene que apuntar también dónde estaba cada uno. */
const loQueOcupa = (modo: Modo, cuantos: number): number =>
  cuantos * (modo === 'cambios' ? 2 * BYTES : BYTES);

function guardar(modo: Modo, lienzo: Lienzo, pintura: Pintura) {
  const sitios = losQueGuarda(modo, pintura);
  return {
    guardado: { sitios, colores: sitios.map((sitio) => lienzo[sitio] ?? 0) },
    bytes: loQueOcupa(modo, sitios.length),
  };
}

export const ocupanTodas = (ordenes: readonly Hecha[]): number =>
  ordenes.reduce((suma, { bytes }) => suma + bytes, 0);

/** Si se pasa del tope se tiran las más viejas. La que se acaba de hacer se queda siempre. */
function alTope(ordenes: readonly Hecha[], tope: number | null): readonly Hecha[] {
  let quedan = ordenes;
  while (tope !== null && quedan.length > 1 && ocupanTodas(quedan) > tope) quedan = quedan.slice(1);
  return quedan;
}

function hacer(estado: Estado, pintura: Pintura): Paso {
  const { modo, lienzo, ordenes, hechas, tope, pintadas } = estado;
  const orden: Hecha = { numero: pintadas + 1, pintura, ...guardar(modo, lienzo, pintura) };
  const todas = [...ordenes.slice(0, hechas), orden];
  const quedan = alTope(todas, tope);
  const viejas = todas.slice(0, todas.length - quedan.length);
  return {
    estado: {
      ...estado,
      lienzo: pintar(lienzo, pintura),
      ordenes: quedan,
      hechas: quedan.length,
      pintadas: pintadas + 1,
      tiradas: estado.tiradas + viejas.length,
    },
    sucesos: [
      {
        tipo: 'pinta',
        orden,
        modo,
        sinRehacer: ordenes.length - hechas,
        viejas,
        quedaban: ordenes.slice(hechas).map(({ numero }) => numero),
      },
    ],
  };
}

function deshacer(estado: Estado): Paso {
  const { ordenes, hechas, lienzo, tiradas } = estado;
  const orden = ordenes[hechas - 1];
  if (orden === undefined) return { estado, sucesos: [{ tipo: 'nada-que-deshacer', tiradas }] };
  const { sitios, colores } = orden.guardado;
  const habia = new Map(sitios.map((sitio, i) => [sitio, colores[i] ?? 0]));
  return {
    estado: {
      ...estado,
      hechas: hechas - 1,
      lienzo: lienzo.map((color, sitio) => habia.get(sitio) ?? color),
    },
    sucesos: [{ tipo: 'deshaz', orden, quedan: hechas - 1 }],
  };
}

function rehacer(estado: Estado): Paso {
  const { ordenes, hechas, lienzo } = estado;
  const orden = ordenes[hechas];
  return orden === undefined
    ? { estado, sucesos: [{ tipo: 'nada-que-rehacer' }] }
    : {
        estado: { ...estado, hechas: hechas + 1, lienzo: pintar(lienzo, orden.pintura) },
        sucesos: [{ tipo: 'rehaz', orden, quedan: ordenes.length - hechas - 1 }],
      };
}

/** La que toca pintar: las del catálogo, una detrás de otra y vuelta a empezar. */
export const laSiguiente = ({ pintadas }: Pick<Estado, 'pintadas'>): Pintura =>
  PINTURAS[pintadas % PINTURAS.length] ?? PINTURAS[0];

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, { tipo }: Accion): Paso {
  switch (tipo) {
    case 'pinta':
      return hacer(estado, laSiguiente(estado));
    case 'llena':
      return hacer(estado, LLENAR);
    case 'deshaz':
      return deshacer(estado);
    case 'rehaz':
      return rehacer(estado);
    case 'seguir': {
      const [orden, ...pendientes] = estado.pendientes;
      return orden === undefined
        ? { estado, sucesos: [{ tipo: 'nada-que-hacer' }] }
        : reducir({ ...estado, pendientes }, orden);
    }
  }
}

export const siguiente = ({ pendientes }: Estado): Accion | null =>
  pendientes.length === 0 ? null : { tipo: 'seguir' };
