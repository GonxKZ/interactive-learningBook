/**
 * Parte el texto de una disección en trozos que encajan unos dentro de otros.
 *
 * Al elegir una pieza se marcan todos sus trozos, y al tocar un carácter se elige la más pequeña que lo
 * contiene. Qué trozo está dentro de cuál lo dice el texto, y no hace falta que sea lo mismo que dice el
 * árbol de las piezas: `int` sale en medio de otras veinte. Lo que no puede ser es que dos se crucen, ni
 * que una parte no aparezca nunca dentro de su madre. Las dos cosas se comprueban aquí, y lo que no encaja
 * se cuenta con el nombre de las piezas.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Tramo } from '../evidencia/evidencia.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Diseccion } from './diseccion.ts';

/** Líneas enteras, desde 1 y las dos incluidas. */
export interface Renglones {
  readonly desde: number;
  readonly hasta: number;
}

/** Las posiciones son las de `slice` sobre el texto: la primera se incluye y la última no. */
export type Trozo =
  | { readonly clase: 'texto'; readonly desde: number; readonly hasta: number }
  | {
      readonly clase: 'pieza';
      readonly id: IdPieza;
      readonly desde: number;
      readonly hasta: number;
      /** La pieza ya ha salido antes: es la misma variable en otra línea. */
      readonly repetida: boolean;
      /** Si ocupa varias líneas de principio a fin, cuáles. */
      readonly renglones: Renglones | null;
      readonly dentro: readonly Trozo[];
    };

/** Una llave en el margen, que abarca las líneas de una pieza. */
export interface Llave extends Renglones {
  readonly id: IdPieza;
  /** Cuántas llaves la contienen. */
  readonly nivel: number;
}

export interface Troceado {
  readonly trozos: readonly Trozo[];
  readonly defectos: readonly string[];
}

type Texto = Pick<Diseccion, 'texto' | 'piezas' | 'tramos'>;

interface Sitio {
  readonly id: IdPieza;
  readonly padre: IdPieza | null;
  readonly hondura: number;
  readonly tramo: Tramo;
  readonly desde: number;
  readonly hasta: number;
}

interface Abierto {
  readonly id: IdPieza | null;
  readonly hasta: number;
  readonly dentro: Trozo[];
  /** Hasta dónde está ya contado lo de dentro. */
  contado: number;
}

/** Dónde cae una línea y una columna en el texto, o `null` si no existen. */
function posicion(lineas: readonly string[], linea: number, columna: number): number | null {
  const suya = lineas[linea - 1];
  if (suya === undefined || columna < 1 || columna > suya.length + 1) return null;
  return lineas.slice(0, linea - 1).reduce((suma, una) => suma + una.length + 1, 0) + columna - 1;
}

function renglonesDe(lineas: readonly string[], tramo: Tramo): Renglones | null {
  const { linea, columna, lineaFinal, columnaFinal } = tramo;
  const antes = lineas[linea - 1]?.slice(0, columna - 1) ?? '';
  const detras = lineas[lineaFinal - 1]?.slice(columnaFinal - 1) ?? '';
  const enteras = lineaFinal > linea && antes.trim() === '' && detras.trim() === '';
  return enteras ? { desde: linea, hasta: lineaFinal } : null;
}

export function trocear({ texto, piezas, tramos }: Texto): Troceado {
  const lineas = texto.split('\n');
  const { ancestros } = indexarAnatomia({ piezas, relaciones: [], recorridos: [] });
  const conocidas = new Set(piezas.map(({ id }) => id));
  const conMadre = new Set<IdPieza>();
  const defectos = Object.keys(tramos)
    .filter((id) => !conocidas.has(id))
    .map((id) => `Hay un tramo para «${id}», que no es ninguna pieza`);

  const sitios = piezas.flatMap(({ id, padre }): readonly Sitio[] => {
    const suyos = tramos[id];
    if (suyos === undefined) {
      defectos.push(`«${id}» no dice dónde está en el texto`);
      return [];
    }
    return suyos.flatMap((tramo) => {
      const desde = posicion(lineas, tramo.linea, tramo.columna);
      const hasta = posicion(lineas, tramo.lineaFinal, tramo.columnaFinal);
      if (desde === null || hasta === null || hasta <= desde) {
        defectos.push(`«${id}» señala un sitio que no está en el texto (línea ${tramo.linea})`);
        return [];
      }
      return [{ id, padre, tramo, desde, hasta, hondura: ancestros(id).length }];
    });
  });
  // De fuera adentro: si dos empiezan y acaban igual, primero la que contiene a la otra.
  const enOrden = sitios.toSorted(
    (una, otra) => una.desde - otra.desde || otra.hasta - una.hasta || una.hondura - otra.hondura,
  );

  const todo: Abierto = { id: null, hasta: texto.length, dentro: [], contado: 0 };
  const abiertos: Abierto[] = [];
  const contar = (en: Abierto, hasta: number): void => {
    if (en.contado < hasta) en.dentro.push({ clase: 'texto', desde: en.contado, hasta });
    en.contado = hasta;
  };
  const cerrarHasta = (lugar: number): Abierto => {
    let cima = abiertos.at(-1);
    while (cima !== undefined && cima.hasta <= lugar) {
      contar(cima, cima.hasta);
      abiertos.pop();
      cima = abiertos.at(-1);
    }
    return cima ?? todo;
  };
  const vistas = new Set<IdPieza>();
  for (const { id, padre, tramo, desde, hasta } of enOrden) {
    const cima = cerrarHasta(desde);
    if (hasta > cima.hasta) {
      defectos.push(`«${cima.id ?? ''}» y «${id}» se cruzan en la línea ${tramo.linea}`);
      continue;
    }
    if (abiertos.some((fuera) => fuera.id === padre)) conMadre.add(id);
    contar(cima, desde);
    const repetida = vistas.has(id);
    vistas.add(id);
    const dentro: Trozo[] = [];
    cima.dentro.push({
      clase: 'pieza',
      id,
      desde,
      hasta,
      repetida,
      renglones: renglonesDe(lineas, tramo),
      dentro,
    });
    cima.contado = hasta;
    abiertos.push({ id, hasta, dentro, contado: desde });
  }
  cerrarHasta(texto.length);
  contar(todo, texto.length);
  for (const { id, padre } of piezas) {
    if (padre !== null && vistas.has(id) && !conMadre.has(id)) {
      defectos.push(`«${id}» no aparece nunca dentro de «${padre}», que es su madre`);
    }
  }
  return { trozos: todo.dentro, defectos };
}

/** Las llaves del margen, de fuera adentro. */
export function llavesDe(trozos: readonly Trozo[], nivel = 0): readonly Llave[] {
  return trozos.flatMap((trozo) => {
    if (trozo.clase === 'texto') return [];
    const { id, renglones, dentro } = trozo;
    if (renglones === null) return llavesDe(dentro, nivel);
    return [{ id, nivel, ...renglones }, ...llavesDe(dentro, nivel + 1)];
  });
}
