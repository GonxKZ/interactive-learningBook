/**
 * Dónde va cada hoja del árbol. Una hoja son 4 KiB, sea de tablas o de datos, y todas se dibujan del mismo tamaño:
 * contar hojas es contar memoria.
 *
 * De alto se mide en renglones y de ancho, en columnas. Hay un renglón por página, por orden de dirección, y una
 * columna por piso. Con pocas páginas todas se ven de cerca. Con muchas, las hojas se tapan unas a otras y de cada una
 * asoma el borde, salvo la que se está mirando, que se ve entera y con sus números. Una tabla que está sola en su
 * columna va entonces en el centro, y sus hilos se abren en abanico.
 */
import {
  LINEAS,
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
import { examinar } from '#dominio/instrumentos/ins-arbol-de-tablas/piezas.ts';
import type { Estado, Orden, Suceso } from '#dominio/instrumentos/ins-arbol-de-tablas/estado.ts';
import {
  LAS_PAGINAS,
  idDeLinea,
  idDePiso,
  idDeTabla,
} from '#dominio/instrumentos/ins-arbol-de-tablas/identificadores.ts';

/** Lo que mide el espacio sin usar entre dos páginas. */
export const HUECO = 0.625;
/** El alto de una hoja. Lo que falta hasta el renglón es el aire que la separa de la siguiente. */
export const HOJA = 0.875;
const AIRE = (1 - HOJA) / 2;
/** Lo que asoma de una hoja a la que tapa la siguiente. */
export const BORDE = 0.125;
/** Las páginas que se pueden ver de cerca a la vez. */
export const DE_CERCA = 16;

/** Dónde acaba una hoja y dónde empieza el número de la línea, en su columna. */
export const CANTO = 0.3;
export const NUMERO = 0.5;

/** Una franja del dibujo: dónde empieza y cuánto ocupa, en renglones. */
export interface Franja {
  readonly y: number;
  readonly alto: number;
}

export interface Renglon extends Franja {
  readonly pagina: number;
  /** Es la que se está poniendo, que aún no está apuntada. */
  readonly entra: boolean;
  /** Se ha puesto en este paso. */
  readonly nueva: boolean;
}

export interface Hueco extends Franja {
  /** Páginas sin usar entre la de encima y la de debajo. */
  readonly paginas: number;
}

/** Donde está el número de una línea, que es donde está la hoja a la que lleva. */
export interface LineaDibujada extends Franja {
  readonly id: string;
  readonly linea: number;
  /** La página que entra ha pasado por aquí. */
  readonly pasada: boolean;
}

/** Donde está su hoja, y lo que ocupan los renglones de sus páginas. */
export interface TablaDibujada extends Franja {
  readonly id: string;
  readonly tabla: Tabla;
  readonly columna: number;
  readonly lineas: readonly LineaDibujada[];
  /** Las líneas ocupadas que van seguidas, para marcarlas en la hoja. */
  readonly rachas: readonly { readonly desde: number; readonly cuantas: number }[];
  /** La ha habido que crear para la página que entra, o en este paso. */
  readonly nueva: boolean;
  /** La línea que toca mirar en ella, y si está vacía. */
  readonly toca: { readonly linea: number; readonly vacia: boolean; readonly y: number } | null;
}

/** Las hojas de una columna que se tapan unas a otras. */
export interface Mazo extends Franja {
  readonly id: string;
  readonly columna: number;
}

/** De la línea de una hoja a lo que lleva. */
export interface Hilo {
  readonly id: string;
  readonly desde: readonly [number, number];
  readonly hacia: readonly [number, number];
  readonly clase: 'puesto' | 'pasado' | 'vacio';
}

export interface Dibujado {
  readonly renglones: readonly Renglon[];
  readonly huecos: readonly Hueco[];
  readonly tablas: readonly TablaDibujada[];
  readonly mazos: readonly Mazo[];
  readonly hilos: readonly Hilo[];
  /** Lo que ocupa todo, en renglones. */
  readonly alto: number;
}

export const columnaDe = (piso: Piso): number => PISOS.length - 1 - piso;
/** La columna de las hojas de datos, detrás de los cuatro pisos. */
export const COLUMNA_DE_DATOS = PISOS.length;

/** Si ocupa un renglón o más, se ve entera y se puede tocar. Si no, solo asoma. */
export const deCerca = ({ alto }: Franja): boolean => alto >= 1;

interface ComoSeApila {
  readonly entra: number | null;
  /** La que se ve de cerca aunque haya muchas. */
  readonly foco: number | null;
  readonly anteriores: readonly number[] | null;
  readonly muchas: boolean;
}

function apilar(paginas: readonly number[], { entra, foco, anteriores, muchas }: ComoSeApila) {
  const renglones: Renglon[] = [];
  const huecos: Hueco[] = [];
  let y = 0;
  let anterior: number | null = null;
  for (const pagina of paginas) {
    if (!muchas && anterior !== null && pagina > anterior + 1) {
      huecos.push({ y, alto: HUECO, paginas: pagina - anterior - 1 });
      y += HUECO;
    }
    const alto = !muchas || pagina === foco ? 1 : BORDE;
    const nueva = pagina !== entra && anteriores !== null && !anteriores.includes(pagina);
    renglones.push({ pagina, entra: pagina === entra, nueva, y, alto });
    y += alto;
    anterior = pagina;
  }
  // La última no la tapa ninguna, y se ve entera.
  const ultimo = renglones.at(-1);
  return { renglones, huecos, alto: ultimo === undefined ? 1 : ultimo.y + 1 };
}

const enOrden = (paginas: readonly number[]): readonly number[] =>
  [...new Set(paginas)].toSorted((una, otra) => una - otra);

/** Las páginas que tienen renglón: las puestas y la que está entrando. */
const conRenglon = ({ paginas, tarea }: Estado): readonly number[] =>
  tarea === null ? paginas : enOrden([...paginas, tarea.pagina]);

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

/** Las que habrá si nadie interviene. */
const lasDelFinal = (estado: Estado): readonly number[] =>
  enOrden([...conRenglon(estado), ...estado.guion.flatMap(paginasDe)]);

/** Todas asoman menos una, que se ve entera. */
const altoDeMuchas = (cuantas: number): number => (cuantas - 1) * BORDE + 1;

/** Alguna de las que faltan irá en medio. Mientras se pone se ven enteras dos, ella y la última. */
function entraEnMedio({ paginas, tarea, guion }: Estado): boolean {
  let ultima = paginas.at(-1) ?? -1;
  for (const pagina of [...(tarea === null ? [] : [tarea.pagina]), ...guion.flatMap(paginasDe)]) {
    if (pagina < ultima) return true;
    ultima = pagina;
  }
  return false;
}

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

/** Dónde va la hoja de una tabla: con la primera de sus páginas o, si está sola y hay muchas, en el centro. */
function dondeVa(tabla: Tabla, renglones: readonly Renglon[], final: readonly number[]): Franja {
  const suya = franjaDe(renglones.filter(({ pagina }) => mismaTabla(tablaDe(pagina, tabla.piso), tabla)));
  const sola = final.every((pagina) => mismaTabla(tablaDe(pagina, tabla.piso), tabla));
  if (final.length <= DE_CERCA || !sola) return suya;
  return { ...suya, y: (altoDeMuchas(final.length) - 1) / 2 };
}

function lineasDibujadas(
  { tablas, tarea }: Estado,
  tabla: Tabla,
  renglones: readonly Renglon[],
  final: readonly number[],
): readonly LineaDibujada[] {
  const debajo = PISOS.find((piso) => piso === tabla.piso - 1);
  const hijas =
    debajo === undefined
      ? renglones
          .filter(({ pagina, entra }) => !entra && mismaTabla(tablaDe(pagina, 0), tabla))
          .map(({ pagina, y, alto }) => ({ linea: lineaDe(pagina, 0), y, alto }))
      : tablas
          .filter(
            (otra) => otra.piso === debajo && mismaTabla(tablaDe(primeraPaginaDe(otra), tabla.piso), tabla),
          )
          .map((otra) => ({
            linea: lineaEnLaDeEncima(otra),
            ...dondeVa(otra, renglones, final),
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

/** Un hilo sale de la altura a la que está la línea en la hoja, que tiene 512. */
function hilosDe(tabla: TablaDibujada): readonly Hilo[] {
  const { id, columna, y, lineas, toca } = tabla;
  const sale = (linea: number): readonly [number, number] => [
    columna + CANTO,
    y + AIRE + (deCerca(tabla) ? ((linea + 0.5) / LINEAS) * HOJA : BORDE / 2),
  ];
  const puestos = lineas.map((linea): Hilo => ({
    id: linea.id,
    desde: sale(linea.linea),
    hacia: deCerca(linea) ? [columna + NUMERO, linea.y + 0.5] : [columna + 1, linea.y + AIRE + BORDE / 2],
    clase: linea.pasada ? 'pasado' : 'puesto',
  }));
  if (toca?.vacia !== true) return puestos;
  return [
    ...puestos,
    {
      id: `${id}/vacia`,
      desde: sale(toca.linea),
      hacia: [columna + NUMERO, toca.y + 0.5],
      clase: 'vacio',
    },
  ];
}

/** Las columnas en las que las hojas se tapan. Cada una se toca entera. */
function mazosDe(tablas: readonly TablaDibujada[], renglones: readonly Renglon[]): readonly Mazo[] {
  const juntar = (id: string, columna: number, suyas: readonly Franja[]): readonly Mazo[] => {
    const [primera, ultima] = [suyas[0], suyas.at(-1)];
    return primera === undefined || ultima === undefined || primera === ultima
      ? []
      : [{ id, columna, y: primera.y, alto: ultima.y + Math.max(1, ultima.alto) - primera.y }];
  };
  return [
    ...PISOS.toReversed().flatMap((piso) =>
      juntar(
        idDePiso(piso),
        columnaDe(piso),
        tablas.filter(({ tabla }) => tabla.piso === piso),
      ),
    ),
    ...juntar(
      LAS_PAGINAS,
      COLUMNA_DE_DATOS,
      renglones.filter(({ entra }) => !entra),
    ),
  ];
}

/** Con muchas, una hoja puede estar en su mazo, y una línea, en su hoja. */
export const guardadaEn = (id: string, estado: Estado): string | null =>
  lasDelFinal(estado).length > DE_CERCA ? (examinar(estado, id)?.padre ?? null) : null;

/** La página en la que está pasando algo. */
export function dondeMirar({ tarea }: Estado, sucesos: readonly Suceso[]): number | null {
  if (tarea !== null) return tarea.pagina;
  for (const suceso of sucesos) {
    if (suceso.tipo === 'puesta') return suceso.pagina;
    if (suceso.tipo === 'puestas') return suceso.desde + (suceso.cuantas - 1) * suceso.salto;
  }
  return null;
}

export function dibujar(
  estado: Estado,
  sucesos: readonly Suceso[] = [],
  anterior: Estado | null = null,
): Dibujado {
  const { tarea } = estado;
  const final = lasDelFinal(estado);
  const muchas = final.length > DE_CERCA;
  const { renglones, huecos, alto } = apilar(conRenglon(estado), {
    entra: tarea?.pagina ?? null,
    foco: dondeMirar(estado, sucesos),
    anteriores: anterior?.paginas ?? null,
    muchas,
  });
  const antiguas = tarea === null ? (anterior ?? estado).tablas : tablasPara(estado.paginas);
  const tablas = estado.tablas.map((tabla): TablaDibujada => {
    const lineas = lineasDibujadas(estado, tabla, renglones, final);
    const seMira = tarea?.piso === tabla.piso && mismaTabla(tablaDe(tarea.pagina, tabla.piso), tabla);
    const linea = seMira ? lineaDe(tarea.pagina, tabla.piso) : 0;
    return {
      id: idDeTabla(tabla),
      tabla,
      columna: columnaDe(tabla.piso),
      ...dondeVa(tabla, renglones, final),
      lineas,
      rachas: rachasDe(lineas.map((una) => una.linea)),
      nueva: !existe(antiguas, tabla),
      toca: seMira
        ? {
            linea,
            vacia: !lineas.some((una) => una.linea === linea),
            y: renglones.find(({ entra }) => entra)?.y ?? 0,
          }
        : null,
    };
  });
  return {
    renglones,
    huecos,
    tablas,
    mazos: muchas ? mazosDe(tablas, renglones) : [],
    hilos: tablas.flatMap(hilosDe),
    alto,
  };
}

/** Cómo quedará el dibujo si nadie interviene. Se deja ese sitio desde el principio, para que nada se mueva luego. */
export function alAcabar(estado: Estado): {
  readonly paginas: number;
  readonly tablas: number;
  readonly alto: number;
} {
  const todas = lasDelFinal(estado);
  const seguidas = apilar(todas, { entra: null, foco: null, anteriores: null, muchas: false });
  const muchas = altoDeMuchas(todas.length) + (entraEnMedio(estado) ? 1 - BORDE : 0);
  return {
    paginas: todas.length,
    tablas: tablasPara(todas).length,
    alto: todas.length > DE_CERCA ? muchas : seguidas.alto,
  };
}
