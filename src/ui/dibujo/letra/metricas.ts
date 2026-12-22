/**
 * Cuánto mide un texto con una letra concreta, sin navegador.
 *
 * Los rótulos de las láminas se pintan sin interletraje (`kern`), sin ligaduras ni alternativas de
 * contexto, así que la anchura de una línea es exactamente la suma de los avances de sus glifos. Con una
 * letra variable el avance cambia con la anchura y el peso elegidos: se calcula como lo hace HarfBuzz,
 * el motor de texto de los navegadores, con las tablas `fvar`, `avar` y `HVAR`.
 */
import type { Tablas } from './sfnt.ts';

/** Valor de cada eje de variación, en las unidades de CSS: `{ wdth: 88, wght: 400 }`. */
export type Ejes = Readonly<Record<string, number>>;

export interface Metricas {
  readonly unidadesPorEme: number;
  /** Altura sobre la línea base y profundidad bajo ella que usa el navegador para la caja de la línea. */
  readonly ascendente: number;
  readonly descendente: number;
  readonly interlineado: number;
  readonly alturaDeMayusculas: number;
  readonly alturaDeX: number;
  /** Glifo de un punto de código; `null` si la letra no lo tiene. */
  readonly glifo: (codigo: number) => number | null;
  /** Avance de un glifo en unidades de la letra, en la instancia pedida. */
  readonly avance: (glifo: number) => number;
}

const F2DOT14 = 16_384;
const leerF2Dot14 = (vista: DataView, desde: number): number => vista.getInt16(desde) / F2DOT14;
const leerFixed = (vista: DataView, desde: number): number => vista.getInt32(desde) / 65_536;
/** Redondeo de C (`roundf`): la mitad se aleja de cero. */
const redondear = (valor: number): number => Math.sign(valor) * Math.round(Math.abs(valor));
const cuantizar = (valor: number): number => redondear(valor * F2DOT14) / F2DOT14;

function exigir(tablas: Tablas, nombre: string): DataView {
  const tabla = tablas.get(nombre);
  if (tabla === undefined) throw new Error(`A la letra le falta la tabla «${nombre}»`);
  return tabla;
}

// — cmap ——————————————————————————————————————————————————————————————————————

function leerCmap(cmap: DataView): (codigo: number) => number | null {
  const cuantas = cmap.getUint16(2);
  const subtablas = Array.from({ length: cuantas }, (_, i) => ({
    plataforma: cmap.getUint16(4 + 8 * i),
    codificacion: cmap.getUint16(6 + 8 * i),
    desde: cmap.getUint32(8 + 8 * i),
  }));
  const formato = (desde: number): number => cmap.getUint16(desde);
  const preferida =
    subtablas.find(({ desde }) => formato(desde) === 12) ??
    subtablas.find(
      ({ plataforma, codificacion, desde }) => plataforma === 3 && codificacion === 1 && formato(desde) === 4,
    ) ??
    subtablas.find(({ desde }) => formato(desde) === 4);
  if (preferida === undefined) throw new Error('La letra no tiene una tabla cmap de formato 4 ni 12');
  return formato(preferida.desde) === 12
    ? cmapFormato12(cmap, preferida.desde)
    : cmapFormato4(cmap, preferida.desde);
}

function cmapFormato12(cmap: DataView, desde: number): (codigo: number) => number | null {
  const grupos = cmap.getUint32(desde + 12);
  return (codigo) => {
    let bajo = 0;
    let alto = grupos - 1;
    while (bajo <= alto) {
      const medio = (bajo + alto) >> 1;
      const grupo = desde + 16 + 12 * medio;
      const inicio = cmap.getUint32(grupo);
      const fin = cmap.getUint32(grupo + 4);
      if (codigo < inicio) alto = medio - 1;
      else if (codigo > fin) bajo = medio + 1;
      else return cmap.getUint32(grupo + 8) + (codigo - inicio) || null;
    }
    return null;
  };
}

function cmapFormato4(cmap: DataView, desde: number): (codigo: number) => number | null {
  const segmentos = cmap.getUint16(desde + 6) / 2;
  const finales = desde + 14;
  const iniciales = finales + 2 * segmentos + 2;
  const deltas = iniciales + 2 * segmentos;
  const saltos = deltas + 2 * segmentos;
  return (codigo) => {
    if (codigo > 0xffff) return null;
    for (let s = 0; s < segmentos; s += 1) {
      if (codigo > cmap.getUint16(finales + 2 * s)) continue;
      const inicio = cmap.getUint16(iniciales + 2 * s);
      if (codigo < inicio) return null;
      const delta = cmap.getInt16(deltas + 2 * s);
      const salto = cmap.getUint16(saltos + 2 * s);
      if (salto === 0) return (codigo + delta) & 0xffff || null;
      const glifo = cmap.getUint16(saltos + 2 * s + salto + 2 * (codigo - inicio));
      return glifo === 0 ? null : (glifo + delta) & 0xffff || null;
    }
    return null;
  };
}

// — Variaciones ————————————————————————————————————————————————————————————————

interface Eje {
  readonly etiqueta: string;
  readonly minimo: number;
  readonly porDefecto: number;
  readonly maximo: number;
}

function leerFvar(fvar: DataView): readonly Eje[] {
  const desde = fvar.getUint16(4);
  const cuantos = fvar.getUint16(8);
  const tamano = fvar.getUint16(10);
  return Array.from({ length: cuantos }, (_, i) => {
    const eje = desde + tamano * i;
    return {
      etiqueta: String.fromCharCode(...[0, 1, 2, 3].map((k) => fvar.getUint8(eje + k))),
      minimo: leerFixed(fvar, eje + 4),
      porDefecto: leerFixed(fvar, eje + 8),
      maximo: leerFixed(fvar, eje + 12),
    };
  });
}

/** Coordenada normalizada (de -1 a 1) de cada eje, ya pasada por `avar`, como la calcula HarfBuzz. */
function normalizar(ejes: readonly Eje[], avar: DataView | undefined, valores: Ejes): readonly number[] {
  const tramosDeAvar = avar === undefined ? [] : leerAvar(avar, ejes.length);
  return ejes.map((eje, i) => {
    const pedido = Math.min(eje.maximo, Math.max(eje.minimo, valores[eje.etiqueta] ?? eje.porDefecto));
    const crudo =
      pedido < eje.porDefecto
        ? (pedido - eje.porDefecto) / (eje.porDefecto - eje.minimo)
        : pedido > eje.porDefecto
          ? (pedido - eje.porDefecto) / (eje.maximo - eje.porDefecto)
          : 0;
    return cuantizar(aplicarTramos(cuantizar(crudo), tramosDeAvar[i] ?? []));
  });
}

type Tramos = readonly (readonly [desde: number, hasta: number])[];

function leerAvar(avar: DataView, ejes: number): readonly Tramos[] {
  const tramos: Tramos[] = [];
  let cursor = 8;
  for (let eje = 0; eje < ejes; eje += 1) {
    const cuantos = avar.getUint16(cursor);
    cursor += 2;
    tramos.push(
      Array.from(
        { length: cuantos },
        (_, k) => [leerF2Dot14(avar, cursor + 4 * k), leerF2Dot14(avar, cursor + 4 * k + 2)] as const,
      ),
    );
    cursor += 4 * cuantos;
  }
  return tramos;
}

function aplicarTramos(valor: number, tramos: Tramos): number {
  if (tramos.length === 0) return valor;
  for (let k = 0; k < tramos.length; k += 1) {
    const [desde, hasta] = tramos[k] ?? [0, 0];
    if (valor === desde) return hasta;
    if (valor < desde) {
      const [antesDesde, antesHasta] = tramos[k - 1] ?? [desde, hasta];
      if (k === 0 || desde === antesDesde) return hasta;
      return antesHasta + ((hasta - antesHasta) * (valor - antesDesde)) / (desde - antesDesde);
    }
  }
  return tramos.at(-1)?.[1] ?? valor;
}

/** Variación del avance de cada glifo según `HVAR`, para unas coordenadas normalizadas. */
function leerHvar(hvar: DataView, coordenadas: readonly number[]): (glifo: number) => number {
  const almacen = hvar.getUint32(4);
  const mapa = hvar.getUint32(8);
  const indiceDe = mapa === 0 ? (glifo: number) => [0, glifo] as const : leerMapaDeIndices(hvar, mapa);
  const regionesDesde = almacen + hvar.getUint32(almacen + 2);
  const ejesEnRegion = hvar.getUint16(regionesDesde);
  const regiones = hvar.getUint16(regionesDesde + 2);
  const escalares = Array.from({ length: regiones }, (_, r) => {
    let producto = 1;
    for (let a = 0; a < ejesEnRegion; a += 1) {
      const base = regionesDesde + 4 + 6 * (r * ejesEnRegion + a);
      producto *= escalarDeEje(
        leerF2Dot14(hvar, base),
        leerF2Dot14(hvar, base + 2),
        leerF2Dot14(hvar, base + 4),
        coordenadas[a] ?? 0,
      );
    }
    return producto;
  });
  const bloques = hvar.getUint16(almacen + 6);
  const datos = Array.from({ length: bloques }, (_, b) => almacen + hvar.getUint32(almacen + 8 + 4 * b));
  return (glifo) => {
    const [exterior, interior] = indiceDe(glifo);
    const bloque = datos[exterior];
    if (bloque === undefined) return 0;
    const elementos = hvar.getUint16(bloque);
    if (interior >= elementos) return 0;
    const palabras = hvar.getUint16(bloque + 2);
    const largas = (palabras & 0x8000) !== 0;
    const anchas = palabras & 0x7fff;
    const cuantasRegiones = hvar.getUint16(bloque + 4);
    const tamanoDeFila = anchas * (largas ? 4 : 2) + (cuantasRegiones - anchas) * (largas ? 2 : 1);
    let cursor = bloque + 6 + 2 * cuantasRegiones + interior * tamanoDeFila;
    let delta = 0;
    for (let k = 0; k < cuantasRegiones; k += 1) {
      const region = hvar.getUint16(bloque + 6 + 2 * k);
      let valor: number;
      if (k < anchas) {
        valor = largas ? hvar.getInt32(cursor) : hvar.getInt16(cursor);
        cursor += largas ? 4 : 2;
      } else {
        valor = largas ? hvar.getInt16(cursor) : hvar.getInt8(cursor);
        cursor += largas ? 2 : 1;
      }
      delta += (escalares[region] ?? 0) * valor;
    }
    return delta;
  };
}

function leerMapaDeIndices(hvar: DataView, desde: number): (glifo: number) => readonly [number, number] {
  const formato = hvar.getUint8(desde);
  const entrada = hvar.getUint8(desde + 1);
  const cuantas = formato === 0 ? hvar.getUint16(desde + 2) : hvar.getUint32(desde + 2);
  const datos = desde + (formato === 0 ? 4 : 6);
  const bitsInteriores = (entrada & 0x0f) + 1;
  const tamano = ((entrada >> 4) & 0x03) + 1;
  return (glifo) => {
    const fila = Math.min(glifo, cuantas - 1);
    let valor = 0;
    for (let k = 0; k < tamano; k += 1) valor = valor * 256 + hvar.getUint8(datos + fila * tamano + k);
    return [Math.floor(valor / 2 ** bitsInteriores), valor % 2 ** bitsInteriores] as const;
  };
}

/** Cuánto pesa una región en un eje. Las reglas son las de la especificación OpenType. */
function escalarDeEje(inicio: number, pico: number, fin: number, coordenada: number): number {
  if (inicio > pico || pico > fin) return 1;
  if (inicio < 0 && fin > 0 && pico !== 0) return 1;
  if (pico === 0 || coordenada === pico) return 1;
  if (coordenada <= inicio || coordenada >= fin) return 0;
  return coordenada < pico ? (coordenada - inicio) / (pico - inicio) : (fin - coordenada) / (fin - pico);
}

// — Todo junto ————————————————————————————————————————————————————————————————

export function leerMetricas(tablas: Tablas, ejes: Ejes = {}): Metricas {
  const head = exigir(tablas, 'head');
  const hhea = exigir(tablas, 'hhea');
  const hmtx = exigir(tablas, 'hmtx');
  const os2 = exigir(tablas, 'OS/2');
  const largas = hhea.getUint16(34);
  const fvar = tablas.get('fvar');
  const hvar = tablas.get('HVAR');
  const variacion =
    fvar === undefined || hvar === undefined
      ? () => 0
      : leerHvar(hvar, normalizar(leerFvar(fvar), tablas.get('avar'), ejes));
  // El bit 7 de fsSelection pide usar las métricas tipográficas en lugar de las de Windows.
  const tipograficas = (os2.getUint16(62) & 0x80) !== 0;
  return {
    unidadesPorEme: head.getUint16(18),
    ascendente: tipograficas ? os2.getInt16(68) : hhea.getInt16(4),
    descendente: -(tipograficas ? os2.getInt16(70) : hhea.getInt16(6)),
    interlineado: tipograficas ? os2.getInt16(72) : hhea.getInt16(8),
    alturaDeMayusculas: os2.getUint16(0) >= 2 ? os2.getInt16(88) : 0,
    alturaDeX: os2.getUint16(0) >= 2 ? os2.getInt16(86) : 0,
    glifo: leerCmap(exigir(tablas, 'cmap')),
    avance: (glifo) => {
      const fila = Math.min(glifo, largas - 1);
      return hmtx.getUint16(4 * fila) + redondear(variacion(glifo));
    },
  };
}
