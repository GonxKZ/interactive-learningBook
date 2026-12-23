/**
 * El programa como un juego de bandejas de papel, unas dentro de otras. Cada bandeja es una construcción y contiene
 * las que puede llevar dentro.
 *
 * Las medidas salen solas de lo que lleva cada una: una ficha es tan ancha como su nombre, y una bandeja, tanto
 * como lo que contiene. Al elegir una línea del programa se encienden las construcciones que hay en ella.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

/** Líneas de `particulas.c` y qué construcciones hay en cada una, sin contar las que las contienen. */
export const LINEAS = {
  2: ['include'],
  4: ['define'],
  6: ['tipo-nuevo'],
  12: ['prototipo'],
  17: ['tipo', 'declarador', 'inicial', 'operador', 'constante'],
  23: ['repetir', 'tipo', 'declarador', 'inicial', 'operador', 'constante', 'bloque'],
  25: ['llamada', 'constante'],
  27: ['operador', 'llamada', 'puntero', 'acceso'],
  35: ['operador', 'acceso', 'constante'],
  44: ['decidir', 'operador', 'constante', 'bloque'],
  50: ['tipo', 'declarador', 'inicial', 'puntero', 'acceso', 'constante'],
  57: ['devuelve', 'parametros', 'tipo', 'declarador', 'bloque'],
  88: ['saltar', 'puntero', 'acceso'],
} as const satisfies Readonly<Record<number, readonly string[]>>;

export interface Estado {
  readonly linea: keyof typeof LINEAS | null;
  /** En un recorrido, las que ya se han contado. Se encienden una a una. */
  readonly contadas?: readonly string[];
}

export const REPOSO: Estado = { linea: 27 };

const MARGEN = 0.6;
const CABECERA = 1.7;
const FONDO_DE_FICHA = 1.8;
const ANCHO_DE_LETRA = 0.5;
const ALTO_DE_CAPA = 0.35;

interface Caja {
  readonly pieza: Pieza;
  readonly hondo: number;
  /** Esquina de detrás a la izquierda, y tamaño. */
  readonly x: number;
  readonly z: number;
  readonly ancho: number;
  readonly fondo: number;
}

const partesDe = (id: string | null): readonly Pieza[] => lamina.piezas.filter(({ padre }) => padre === id);

const sinMarcas = (nombre: string): string => nombre.replaceAll('`', '');

/** Coloca una pieza con su esquina en (0, 0), y dentro de ella todo lo que lleva. */
function colocar(pieza: Pieza, hondo: number): readonly [Caja, ...Caja[]] {
  const anchoDelNombre = Math.max(4, sinMarcas(pieza.nombre).length * ANCHO_DE_LETRA + 1);
  const dentro = partesDe(pieza.id).map((parte) => colocar(parte, hondo + 1));
  if (dentro.length === 0) {
    return [{ pieza, hondo, x: 0, z: 0, ancho: anchoDelNombre, fondo: FONDO_DE_FICHA }];
  }
  // Se llenan filas hasta un ancho parecido al del lado que saldría si la bandeja fuera algo más ancha que honda.
  const superficie = dentro.reduce((suma, [caja]) => suma + (caja.ancho + MARGEN) * (caja.fondo + MARGEN), 0);
  const tope = Math.max(Math.sqrt(superficie * 2.4), ...dentro.map(([caja]) => caja.ancho));
  const cajas: Caja[] = [];
  let x = MARGEN;
  let z = MARGEN;
  let alto = 0;
  let ancho = anchoDelNombre;
  for (const grupo of dentro) {
    const [madre] = grupo;
    if (x > MARGEN && x + madre.ancho > tope + MARGEN) {
      x = MARGEN;
      z += alto + MARGEN;
      alto = 0;
    }
    for (const caja of grupo) cajas.push({ ...caja, x: caja.x + x, z: caja.z + z });
    x += madre.ancho + MARGEN;
    ancho = Math.max(ancho, x);
    alto = Math.max(alto, madre.fondo);
  }
  return [{ pieza, hondo, x: 0, z: 0, ancho, fondo: z + alto + CABECERA }, ...cajas];
}

export const CAJAS: readonly Caja[] = partesDe(null).flatMap((pieza) => colocar(pieza, 0));

const MAS_HONDO = Math.max(...CAJAS.map(({ hondo }) => hondo));

function bandeja(caja: Caja, encendidas: readonly string[], fuera: Pick<Caja, 'ancho' | 'fondo'>): Solido {
  const { pieza, hondo, ancho, fondo } = caja;
  const esFicha = partesDe(pieza.id).length === 0;
  const encendida = encendidas.includes(pieza.id);
  return {
    id: pieza.id,
    pieza: pieza.id,
    forma: 'caja',
    en: [caja.x + ancho / 2 - fuera.ancho / 2, hondo * ALTO_DE_CAPA, caja.z + fondo / 2 - fuera.fondo / 2],
    mide: [ancho, ALTO_DE_CAPA * 0.8, fondo],
    material: esFicha ? 'papel' : 'carton',
    tono: esFicha ? 0.3 : 0.25 - hondo * 0.15,
    luz: encendida ? 1 : 0,
    // El nombre va en el borde de delante, que es el que no tapa lo que lleva dentro.
    impresos: [
      {
        texto: sinMarcas(pieza.nombre),
        en: [0, esFicha ? 0 : fondo / 2 - CABECERA / 2 + 0.2],
        cuerpo: esFicha ? 0.75 : 0.9,
        letra: pieza.nombre.includes('`') ? 'codigo' : 'interfaz',
      },
    ],
    // Cada capa sube el doble que la de debajo, y primero sale la de más arriba.
    aparte: [0, hondo * 2.6, 0],
    turno: 1 - hondo / Math.max(1, MAS_HONDO),
  };
}

export function montaje({ linea, contadas }: Estado): Montaje {
  const encendidas: readonly string[] = contadas ?? (linea === null ? [] : LINEAS[linea]);
  const fuera = CAJAS[0] ?? { ancho: 1, fondo: 1 };
  return {
    metros: 0.01,
    pose: {
      mira: [0.5, 0.4, fuera.fondo * 0.09],
      distancia: Math.max(fuera.ancho, fuera.fondo) * 2.24,
      grados: -12,
      altura: 52,
    },
    solidos: CAJAS.map((caja) => bandeja(caja, encendidas, fuera)),
  };
}

/** En cada paso de los recorridos se enciende una construcción más, la que se está contando. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  if (pasos[paso] === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return {
    linea: recorrido === 'linea-23' ? 23 : 27,
    contadas: pasos.slice(0, paso + 1).map(({ pieza }) => pieza),
  };
}
