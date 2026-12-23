/**
 * Dónde va cada cosa del árbol. Una página ocupa un renglón, por orden de dirección, y una tabla, todos los renglones
 * de las páginas que cuelgan de ella. Así una tabla compartida se ve alta, y una que solo sirve a una página, no.
 */
import {
  PISOS,
  existe,
  lineaDe,
  lineaEnLaDeEncima,
  mismaTabla,
  primeraPaginaDe,
  tablaDe,
  tablasPara,
} from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';
import type { Piso, Tabla } from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';
import type { Estado, Orden, Suceso } from '#dominio/instrumentos/ins-arbol-de-tablas/estado.ts';
import { idDeLinea, idDeTabla } from '#dominio/instrumentos/ins-arbol-de-tablas/identificadores.ts';

/** Lo que mide el espacio sin usar entre dos páginas, en renglones. */
export const HUECO = 0.625;
/** Con más páginas, los huecos no se dibujan y los renglones van seguidos. */
const PAGINAS_CON_HUECOS = 16;

/** Una franja del dibujo: dónde empieza y cuánto ocupa, en renglones. */
export interface Franja {
  readonly y: number;
  readonly alto: number;
}

export interface Renglon extends Franja {
  readonly pagina: number;
  /** Es la que se está poniendo, que aún no está apuntada. */
  readonly entra: boolean;
}

export interface Hueco extends Franja {
  /** Páginas sin usar entre la de encima y la de debajo. */
  readonly paginas: number;
}

export interface LineaDibujada extends Franja {
  readonly id: string;
  readonly linea: number;
  /** La página que entra ha pasado por aquí. */
  readonly pasada: boolean;
}

export interface TablaDibujada extends Franja {
  readonly id: string;
  readonly tabla: Tabla;
  readonly columna: number;
  readonly lineas: readonly LineaDibujada[];
  /** Las líneas ocupadas que van seguidas, para el canto. */
  readonly rachas: readonly { readonly desde: number; readonly cuantas: number }[];
  /** La ha habido que crear para la página que entra. */
  readonly nueva: boolean;
  /** La línea que toca mirar en ella, y si está vacía. */
  readonly toca: { readonly linea: number; readonly vacia: boolean; readonly y: number } | null;
}

const columnaDe = (piso: Piso): number => PISOS.length - 1 - piso;

function apilar(paginas: readonly number[], entra: number | null) {
  const conHuecos = paginas.length <= PAGINAS_CON_HUECOS;
  const renglones: Renglon[] = [];
  const huecos: Hueco[] = [];
  let y = 0;
  let anterior: number | null = null;
  for (const pagina of paginas) {
    if (conHuecos && anterior !== null && pagina > anterior + 1) {
      huecos.push({ y, alto: HUECO, paginas: pagina - anterior - 1 });
      y += HUECO;
    }
    renglones.push({ pagina, entra: pagina === entra, y, alto: 1 });
    y += 1;
    anterior = pagina;
  }
  return { renglones, huecos, alto: Math.max(y, 1) };
}

const enOrden = (paginas: readonly number[]): readonly number[] =>
  [...new Set(paginas)].toSorted((una, otra) => una - otra);

/** Las páginas que tienen renglón: las puestas y la que está entrando. */
const conRenglon = ({ paginas, tarea }: Estado): readonly number[] =>
  tarea === null ? paginas : enOrden([...paginas, tarea.pagina]);

/** Lo que ocupan unos renglones, del primero al último. */
function franjaDe(renglones: readonly Renglon[]): Franja {
  const [primero, ultimo] = [renglones[0], renglones.at(-1)];
  return primero === undefined || ultimo === undefined
    ? { y: 0, alto: 1 }
    : { y: primero.y, alto: ultimo.y + ultimo.alto - primero.y };
}

export function rachasDe(
  lineas: readonly number[],
): readonly { readonly desde: number; readonly cuantas: number }[] {
  const rachas: { desde: number; cuantas: number }[] = [];
  for (const linea of lineas) {
    const ultima = rachas.at(-1);
    if (ultima !== undefined && ultima.desde + ultima.cuantas === linea) ultima.cuantas += 1;
    else rachas.push({ desde: linea, cuantas: 1 });
  }
  return rachas;
}

function lineasDibujadas(estado: Estado, tabla: Tabla, suyos: readonly Renglon[]): readonly LineaDibujada[] {
  const { tablas, tarea } = estado;
  const debajo = PISOS.find((piso) => piso === tabla.piso - 1);
  const hijas =
    debajo === undefined
      ? suyos
          .filter(({ entra }) => !entra)
          .map(({ pagina, y, alto }) => ({ linea: lineaDe(pagina, 0), y, alto }))
      : tablas
          .filter(
            (otra) => otra.piso === debajo && mismaTabla(tablaDe(primeraPaginaDe(otra), tabla.piso), tabla),
          )
          .map((otra) => ({
            linea: lineaEnLaDeEncima(otra),
            ...franjaDe(suyos.filter(({ pagina }) => mismaTabla(tablaDe(pagina, debajo), otra))),
          }));
  const pasada = tarea !== null && tarea.piso < tabla.piso ? lineaDe(tarea.pagina, tabla.piso) : null;
  const porElla = tarea !== null && mismaTabla(tablaDe(tarea.pagina, tabla.piso), tabla);
  return hijas
    .map((hija) => ({
      ...hija,
      id: idDeLinea(tabla, hija.linea),
      pasada: porElla && hija.linea === pasada,
    }))
    .toSorted((una, otra) => una.linea - otra.linea);
}

export function dibujar(estado: Estado): {
  readonly renglones: readonly Renglon[];
  readonly huecos: readonly Hueco[];
  readonly tablas: readonly TablaDibujada[];
  /** Lo que ocupa todo, en renglones. */
  readonly alto: number;
} {
  const { tarea } = estado;
  const { renglones, huecos, alto } = apilar(conRenglon(estado), tarea?.pagina ?? null);
  const antiguas = tablasPara(estado.paginas);
  const tablas = estado.tablas.map((tabla): TablaDibujada => {
    const suyos = renglones.filter(({ pagina }) => mismaTabla(tablaDe(pagina, tabla.piso), tabla));
    const lineas = lineasDibujadas(estado, tabla, suyos);
    const seMira =
      tarea !== null && tarea.piso === tabla.piso && mismaTabla(tablaDe(tarea.pagina, tabla.piso), tabla);
    const linea = seMira ? lineaDe(tarea.pagina, tabla.piso) : 0;
    return {
      id: idDeTabla(tabla),
      tabla,
      columna: columnaDe(tabla.piso),
      ...franjaDe(suyos),
      lineas,
      rachas: rachasDe(lineas.map((una) => una.linea)),
      nueva: tarea !== null && !existe(antiguas, tabla),
      toca: seMira
        ? {
            linea,
            vacia: !lineas.some((una) => una.linea === linea),
            y: suyos.find(({ entra }) => entra)?.y ?? 0,
          }
        : null,
    };
  });
  return { renglones, huecos, tablas, alto };
}

const paginasDe = (orden: Orden): readonly number[] => {
  switch (orden.tipo) {
    case 'poner':
      return [orden.pagina];
    case 'poner-varias':
      return Array.from({ length: orden.cuantas }, (_, i) => orden.desde + i * orden.salto);
    case 'quitar':
      return [];
  }
};

/** Cómo quedará el dibujo si nadie interviene. Se deja ese sitio desde el principio, para que nada se mueva luego. */
export function alAcabar(estado: Estado): {
  readonly paginas: number;
  readonly tablas: number;
  readonly alto: number;
} {
  const todas = enOrden([...conRenglon(estado), ...estado.guion.flatMap(paginasDe)]);
  return { paginas: todas.length, tablas: tablasPara(todas).length, alto: apilar(todas, null).alto };
}

/** La página en la que está pasando algo. */
export function dondeMirar({ tarea }: Estado, sucesos: readonly Suceso[]): number | null {
  if (tarea !== null) return tarea.pagina;
  for (const suceso of sucesos) {
    if (suceso.tipo === 'puesta') return suceso.pagina;
    if (suceso.tipo === 'puestas') return suceso.desde + (suceso.cuantas - 1) * suceso.salto;
  }
  return null;
}
