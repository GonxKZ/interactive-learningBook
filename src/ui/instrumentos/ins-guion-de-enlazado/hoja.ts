/** Las líneas del guion, tal como están escritas: cuál crea un nombre, cuál está siguiendo el enlazador y cuál falla. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { colocadas } from '#dominio/instrumentos/ins-guion-de-enlazado/colocadas.ts';
import type { Estado } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';
import { leerGuion } from '#dominio/instrumentos/ins-guion-de-enlazado/guion.ts';
import { nombresConId } from '#dominio/instrumentos/ins-guion-de-enlazado/piezas.ts';

export interface Nombre {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly valor: number;
}
export interface Linea {
  readonly texto: string;
  /** Si aquí se crea un nombre. Su sitio se guarda desde el principio, para que nada se mueva al aparecer. */
  readonly creaNombre: boolean;
  readonly nombre: Nombre | null;
  /** El enlazador acaba de cumplir la orden de la que es esta línea. */
  readonly activa: boolean;
  readonly falla: boolean;
}
export interface Hoja {
  readonly lineas: readonly Linea[];
  /** Los que vienen de los archivos compilados, como `main`. No están escritos en el guion. */
  readonly deLosArchivos: readonly Nombre[];
}

interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

/** De la línea en la que empieza una orden a aquella en la que se cierran sus llaves. */
function tramoDe(lineas: readonly string[], desde: number): Tramo {
  let abiertas = 0;
  let haAbierto = false;
  for (let i = desde; i <= lineas.length; i += 1) {
    for (const [llave] of (lineas[i - 1] ?? '').matchAll(/[{}]/gu)) {
      abiertas += llave === '{' ? 1 : -1;
      haAbierto = true;
    }
    if (haAbierto && abiertas <= 0) return { desde, hasta: i };
  }
  return { desde, hasta: desde };
}

/** La línea de cada queja que tiene una, y la orden de cada sección que no cabe o que pisa a otra. */
function lineasQueFallan({ enlace, fase }: Estado, ordenes: ReadonlyMap<string, Tramo>): ReadonlySet<number> {
  if (fase.tipo !== 'no-enlaza' || enlace === null) return new Set();
  return new Set(
    enlace.quejas.flatMap((queja) => {
      if ('linea' in queja) return queja.linea;
      const seccion =
        queja.clase === 'no-cabe' ? queja.seccion : queja.clase === 'se-pisan' ? queja.otra : null;
      const tramo = seccion === null ? undefined : ordenes.get(seccion);
      // La región está escrita donde se cierra la orden.
      return tramo === undefined ? [] : tramo.hasta;
    }),
  );
}

export function hojaDe(estado: Estado): Hoja {
  const escritas = estado.configuracion.guion.trimEnd().split('\n');
  const guion = leerGuion(estado.configuracion.guion);
  const ordenes = new Map<string, Tramo>();
  /** Si un nombre se escribe varias veces, cuenta la última. */
  const dondeSeCrea = new Map<string, number>();
  for (const orden of 'clase' in guion ? [] : guion.ordenes) {
    if (orden.tipo === 'salida') ordenes.set(orden.nombre, tramoDe(escritas, orden.linea));
    for (const una of orden.tipo === 'salida' ? orden.dentro : [orden]) {
      if (una.tipo === 'asignar' && una.nombre !== '.') dondeSeCrea.set(una.nombre, una.linea);
    }
  }
  const nombres = nombresConId(estado).map(({ id, simbolo: { nombre, valor } }) => ({ id, nombre, valor }));
  /** En una línea cabe el valor de un nombre. Si crea dos, el otro va con los de los archivos. */
  const enSuLinea = new Map(
    nombres.flatMap((uno) => {
      const linea = dondeSeCrea.get(uno.nombre);
      return linea === undefined ? [] : [[linea, uno] as const];
    }),
  );
  const conNombre = new Set(dondeSeCrea.values());
  const ultima = estado.fase.tipo === 'colocando' ? colocadas(estado).at(-1)?.nombre : undefined;
  const activa = ultima === undefined ? undefined : ordenes.get(ultima);
  const fallan = lineasQueFallan(estado, ordenes);
  return {
    lineas: escritas.map((texto, i) => ({
      texto,
      creaNombre: conNombre.has(i + 1),
      nombre: enSuLinea.get(i + 1) ?? null,
      activa: activa !== undefined && i + 1 >= activa.desde && i + 1 <= activa.hasta,
      falla: fallan.has(i + 1),
    })),
    deLosArchivos: nombres.filter((uno) => enSuLinea.get(dondeSeCrea.get(uno.nombre) ?? 0) !== uno),
  };
}
