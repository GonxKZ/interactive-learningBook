/**
 * Arriba, las cinco cosas guardadas; en medio, la memoria, un trozo en cada renglón; abajo, la tabla de los handles.
 * De cada cosa sale una flecha a donde lleva. A lo ancho se mide en tantos por ciento y a lo alto en `rem`.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { MANERAS, llevaA } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import type {
  Bloque,
  Clase,
  Hallazgo,
  Manera,
  Mundo,
} from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';

export const POR_FILA = 8;
/** El pasillo de la derecha, por el que baja la flecha del handle hasta la tabla. */
const PASILLO = 6;
export const ANCHO_DE_CASILLA = (100 - PASILLO) / POR_FILA;

const TARJETAS = 2.75;
const AIRE = 1.75;
const LETRERO = 0.875;
export const ALTO_DE_CASILLA = 1.625;
const ENTRE_TROZOS = 0.5;
export const ALTO_DE_LUGAR = 1.5;
const ANTES_DE_LA_TABLA = 0.875;
/** Sitio para dos trozos siempre, para que la tabla no baje cuando la caja se muda. */
const DOS_TROZOS = 2 * (LETRERO + ALTO_DE_CASILLA) + ENTRE_TROZOS;

interface Punto {
  readonly x: number;
  readonly y: number;
}

export interface CasillaDibujada extends Punto {
  readonly id: IdPieza;
  readonly posicion: number;
  readonly letra: string | null;
  /** La partícula, si la casilla es de la caja. */
  readonly particula: IdPieza | null;
}

export interface TrozoDibujado {
  readonly id: IdPieza;
  readonly numero: number;
  readonly direccion: string;
  readonly duena: Bloque['duena'];
  readonly y: number;
  readonly alto: number;
  readonly casillas: readonly CasillaDibujada[];
}

export interface LugarDibujado extends Punto {
  readonly id: IdPieza;
  readonly cual: number;
  readonly posicion: number | null;
  readonly generacion: number;
}

export interface Flecha {
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  readonly trazo: string;
  readonly punta: Punto;
  readonly bien: boolean;
}

export interface Tarjeta {
  readonly id: IdPieza;
  readonly manera: Manera;
  readonly x: number;
  readonly guarda: string;
  readonly hallazgo: Hallazgo;
}

export interface Lamina {
  readonly tarjetas: readonly Tarjeta[];
  readonly trozos: readonly TrozoDibujado[];
  readonly tabla: { readonly y: number; readonly lugares: readonly LugarDibujado[] };
  readonly flechas: readonly Flecha[];
  readonly alto: number;
}

const enHexadecimal = (direccion: number): string => `0x${direccion.toString(16)}`;
const redondear = (numero: number): number => Math.round(numero * 1000) / 1000;
const filasDe = (cuantas: number): number => Math.max(1, Math.ceil(cuantas / POR_FILA));
const centroDe = (posicion: number): number => ((posicion % POR_FILA) + 0.5) * ANCHO_DE_CASILLA;

function losTrozos({ bloques, caja, cuantas }: Mundo): readonly TrozoDibujado[] {
  let y = TARJETAS + AIRE;
  return bloques.map(({ id, base, duena, casillas }) => {
    const alto = LETRERO + filasDe(casillas.length) * ALTO_DE_CASILLA;
    const suyo = y;
    y += alto + ENTRE_TROZOS;
    return {
      id: `bloque/${String(id)}`,
      numero: id,
      direccion: enHexadecimal(base),
      duena,
      y: suyo,
      alto,
      casillas: casillas.map((letra, posicion) => ({
        id: `bloque/${String(id)}/${String(posicion)}`,
        posicion,
        letra,
        particula: id === caja && posicion < cuantas && letra !== null ? `particula/${letra}` : null,
        x: (posicion % POR_FILA) * ANCHO_DE_CASILLA,
        y: suyo + LETRERO + Math.floor(posicion / POR_FILA) * ALTO_DE_CASILLA,
      })),
    };
  });
}

const loQueGuarda = ({ guardado }: Mundo, manera: Manera): string => {
  if (manera === 'indice') return String(guardado.indice);
  if (manera === 'handle')
    return `${String(guardado.handle.lugar)}, gen. ${String(guardado.handle.generacion)}`;
  return enHexadecimal(guardado.direccion);
};

/** Una curva de lápiz que sale hacia abajo y llega de frente. */
function curva(de: Punto, a: Punto): string {
  const medio = (a.y - de.y) / 2;
  return `M${[de.x, de.y].map(redondear).join(' ')}C${[de.x, de.y + medio, a.x, a.y - medio, a.x, a.y].map(redondear).join(' ')}`;
}

export function dibujar(mundo: Mundo): Lamina {
  const trozos = losTrozos(mundo);
  const ultimo = trozos.at(-1);
  const tablaEn =
    Math.max(TARJETAS + AIRE + DOS_TROZOS, (ultimo?.y ?? 0) + (ultimo?.alto ?? 0)) + ANTES_DE_LA_TABLA;
  const lugares = mundo.tabla.map(({ posicion, generacion }, cual): LugarDibujado => ({
    id: `tabla/${String(cual)}`,
    cual,
    posicion,
    generacion,
    x: (cual % POR_FILA) * ANCHO_DE_CASILLA,
    y: tablaEn + Math.floor(cual / POR_FILA) * ALTO_DE_LUGAR,
  }));
  const casillaEn = ({ bloque, posicion }: NonNullable<Hallazgo['donde']>): CasillaDibujada | undefined =>
    trozos.find(({ numero }) => numero === bloque)?.casillas[posicion];
  const tarjetas = MANERAS.map((manera, i): Tarjeta => ({
    id: `manera/${manera}`,
    manera,
    x: (i * 100) / MANERAS.length,
    guarda: loQueGuarda(mundo, manera),
    hallazgo: llevaA(mundo, manera),
  }));
  const directas = tarjetas.flatMap(({ id, manera, x, hallazgo: { clase, donde } }): readonly Flecha[] => {
    const casilla = manera === 'handle' || donde === null ? undefined : casillaEn(donde);
    if (casilla === undefined) return [];
    const punta = { x: centroDe(casilla.posicion), y: casilla.y };
    const de = { x: x + 50 / MANERAS.length, y: TARJETAS };
    return [{ desde: id, hacia: casilla.id, trazo: curva(de, punta), punta, bien: clase === 'bien' }];
  });
  return {
    tarjetas,
    trozos,
    tabla: { y: tablaEn, lugares },
    flechas: [...directas, ...porLaTabla(mundo, lugares, casillaEn)],
    alto: tablaEn + LETRERO + filasDe(lugares.length) * ALTO_DE_LUGAR + 0.25,
  };
}

/** El handle va a su lugar de la tabla, y es la tabla la que sabe en qué casilla está. */
function porLaTabla(
  mundo: Mundo,
  lugares: readonly LugarDibujado[],
  casillaEn: (donde: NonNullable<Hallazgo['donde']>) => CasillaDibujada | undefined,
): readonly Flecha[] {
  const { lugar, generacion } = mundo.guardado.handle;
  const suyo = lugares[lugar];
  if (suyo === undefined) return [];
  const bien = suyo.posicion !== null && suyo.generacion === generacion;
  const pasillo = 100 - PASILLO / 3;
  const alLugar = { x: suyo.x + 0.7 * ANCHO_DE_CASILLA, y: suyo.y };
  const giro = suyo.y - ANTES_DE_LA_TABLA / 2;
  const ida: Flecha = {
    desde: 'manera/handle',
    hacia: suyo.id,
    trazo: [
      `M90 ${String(TARJETAS)}`,
      `Q90 ${String(TARJETAS + 0.5)} ${String(redondear((90 + pasillo) / 2))} ${String(TARJETAS + 0.5)}`,
      `T${String(redondear(pasillo))} ${String(TARJETAS + 1)}`,
      `V${String(redondear(giro - 0.4))}`,
      `Q${String(redondear(pasillo))} ${String(redondear(giro))} ${String(redondear(pasillo - 2.5))} ${String(redondear(giro))}`,
      `H${String(redondear(alLugar.x + 2.5))}`,
      `Q${String(redondear(alLugar.x))} ${String(redondear(giro))} ${String(redondear(alLugar.x))} ${String(alLugar.y)}`,
    ].join(''),
    punta: alLugar,
    bien,
  };
  const casilla =
    suyo.posicion === null ? undefined : casillaEn({ bloque: mundo.caja, posicion: suyo.posicion });
  if (casilla === undefined) return [ida];
  const abajo = { x: centroDe(casilla.posicion), y: casilla.y + ALTO_DE_CASILLA };
  const arriba = { x: suyo.x + 0.3 * ANCHO_DE_CASILLA, y: suyo.y };
  return [ida, { desde: suyo.id, hacia: casilla.id, trazo: curva(arriba, abajo), punta: abajo, bien }];
}

/** Lo que se lee en la tarjeta: a dónde lleva. */
export const ACABA: Readonly<Record<Clase, (letra: string) => string>> = {
  bien: (letra) => `lleva a ${letra}`,
  otra: (letra) => `lleva a ${letra}`,
  vacia: () => 'casilla vacía',
  liberado: () => 'ya liberado',
  ajena: (letra) => `${letra}, de otra`,
  'sin-permiso': () => 'sin permiso',
  'no-esta': () => 'ya no está',
};
