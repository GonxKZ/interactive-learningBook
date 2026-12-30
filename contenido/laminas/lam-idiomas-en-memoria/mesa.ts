/**
 * Los nueve objetos a la vez, hechos con ladrillos en los que cada tetón es un byte. Los de cobre son direcciones, los
 * verdes son datos, los grises los pone `malloc` y donde no hay ladrillo no hay nada útil. Detrás, en alto, está el
 * montón: ahí van los dos que piden memoria, y un hilo lleva a cada uno desde su puntero.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, enCuesta, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Los ladrillos que se señalan, que se levantan y se encienden. */
type Mira = readonly string[];

/** Lo que mide un tetón con su aire. Un ladrillo tiene dos filas, así que ocho bytes son cuatro de largo. */
const TETON = 0.75;
const ALTO = 0.85;
const FONDO = 2 * TETON;
const largoDe = (bytes: number): number => Math.ceil(bytes / 2) * TETON;
const OCHO = largoDe(8);
const PISO = 0.35;
/** El montón está más alto que la pila. */
const MONTON = 1.1;
/** Al separar las piezas suben todas las de detrás: si no, las taparía la fila de delante. */
const SUBE = { aparte: [0, 1.5, 0] } as const satisfies Mas;

/** La esquina del fondo de cada fila, y el centro de cada objeto. */
const Z = { monton: -7.4, detras: -1.6, delante: 4.5 } as const;
const X = {
  chispa: -11,
  fuerza: -3.6,
  virtual: 4.6,
  recurrente: 9.8,
  pin: 13.4,
  cuenta: -11,
  guarda: -4.2,
  distancia: 3.6,
  edicion: 11.5,
} as const;

const DE = {
  direccion: { material: 'cobre', tono: 0 },
  dato: { material: 'laca', tono: 0.35 },
  malloc: { material: 'tungsteno', tono: -0.1 },
  si: { material: 'oro', tono: 0 },
} as const satisfies Readonly<Record<string, { material: Material; tono: number }>>;

/** Un ladrillo con sus tetones. `en` es la esquina de la izquierda y del fondo. */
function ladrillo(
  id: string,
  [x, y, z]: V3,
  bytes: number,
  clase: keyof typeof DE,
  mira: Mira,
  { pieza = id, senal = pieza }: { readonly pieza?: string; readonly senal?: string } = {},
): readonly Solido[] {
  const { material, tono } = DE[clase];
  const [columnas, filas] = bytes === 1 ? [1, 1] : [bytes / 2, 2];
  const senalado = mira.includes(senal);
  const base = y + (senalado ? 0.55 : 0);
  const mas: Mas = { ...SUBE, tono, luz: senalado ? 0.5 : 0 };
  return [
    caja(
      id,
      pieza,
      [x + (columnas * TETON) / 2, base, z + (filas * TETON) / 2],
      [columnas * TETON - 0.05, ALTO, filas * TETON - 0.05],
      material,
      { ...mas, canto: 0.05 },
    ),
    {
      id: `${id}/tetones`,
      pieza,
      forma: 'cilindro',
      en: [x + TETON / 2, base + ALTO, z + TETON / 2],
      mide: [TETON * 0.62, 0.2, TETON * 0.62],
      material,
      copias: { cuantas: [columnas, 1, filas], paso: [TETON, 0, TETON] },
      ...mas,
    },
  ];
}

/** Bytes que no usa nadie: el sitio está, y no hay ladrillo. */
function relleno(id: string, pieza: string, [x, y, z]: V3, bytes: number, mira: Mira): Solido {
  const senalado = mira.includes(id);
  return caja(
    id,
    pieza,
    [x + largoDe(bytes) / 2, y, z + FONDO / 2],
    [largoDe(bytes) - 0.05, senalado ? 0.3 : 0.07, FONDO - 0.05],
    'plastico',
    { ...SUBE, tono: 0.15, luz: senalado ? 0.5 : 0 },
  );
}

/** Un letrero en cuesta, para que se lea también en un teléfono. `en` es el centro de su borde de delante. */
function letrero(id: string, pieza: string | null, [x, y, z]: V3, texto: string, cuerpo = 1.2): Solido {
  const hondo = cuerpo * 1.6;
  return enCuesta(
    caja(id, pieza, [x, y, z], [anchoDeLetra(texto, cuerpo) + 0.5, 0.08, hondo], 'papel', {
      ...SUBE,
      impresos: [letra(texto, cuerpo)],
    }),
  );
}
/** El nombre es de la pieza que se dice: si fuera del objeto entero, al ir a verlo solo se enfocaría su letrero. */
const nombre = (objeto: keyof typeof X, pieza: string, texto: string, z: number): Solido =>
  letrero(`${objeto}/nombre`, pieza, [X[objeto], PISO, z + FONDO + 1.9], texto);

/** Del puntero a lo primero que señala, que va detrás de lo que apunta `malloc`. */
function hilo(objeto: 'chispa' | 'fuerza', mira: Mira): readonly Solido[] {
  const pieza = `${objeto}/puntero`;
  const x = X[objeto];
  return flecha(
    `${objeto}/hilo`,
    pieza,
    [x, PISO + ALTO + 0.2, Z.detras + 0.4],
    [x + 0.4, MONTON + ALTO + 0.2, Z.monton + 0.8],
    { radio: 0.11, arco: 1.6 },
    { ...SUBE, luz: mira.includes(pieza) ? 0.4 : 0 },
  );
}

/** El puntero de los dos que piden memoria, debajo de la mitad de su bloque. */
const puntero = (objeto: 'chispa' | 'fuerza', mira: Mira): readonly Solido[] => [
  ...ladrillo(`${objeto}/puntero`, [X[objeto] - OCHO / 2, PISO, Z.detras], 8, 'direccion', mira),
  ...hilo(objeto, mira),
];

/** En los dos bloques, `malloc` guarda 8 bytes suyos delante y reparte de dieciséis en dieciséis. */
function enElMonton(mira: Mira): readonly Solido[] {
  const chispa = X.chispa - OCHO;
  const fuerza = X.fuerza - OCHO;
  const [detras, delante] = [Z.monton, Z.monton + FONDO];
  return [
    ...ladrillo('chispa/cabecera', [chispa, MONTON, detras], 8, 'malloc', mira),
    ...ladrillo('chispa/dentro-0', [chispa + OCHO, MONTON, detras], 8, 'dato', mira, {
      pieza: 'chispa/dentro',
    }),
    ...ladrillo('chispa/dentro-1', [chispa, MONTON, delante], 12, 'dato', mira, { pieza: 'chispa/dentro' }),
    relleno('chispa/relleno', 'chispa/relleno', [chispa + largoDe(12), MONTON, delante], 4, mira),
    ...ladrillo('fuerza/cabecera', [fuerza, MONTON, detras], 8, 'malloc', mira, { pieza: 'fuerza' }),
    ...ladrillo('fuerza/direccion', [fuerza + OCHO, MONTON, detras], 8, 'direccion', mira, {
      senal: 'fuerza/puntero',
    }),
    ...ladrillo('fuerza/peso', [fuerza, MONTON, delante], 4, 'dato', mira, { senal: 'fuerza/puntero' }),
    relleno('fuerza/relleno', 'fuerza/peso', [fuerza + largoDe(4), MONTON, delante], 4, mira),
    relleno('fuerza/de-mas', 'fuerza', [fuerza + OCHO, MONTON, delante], 8, mira),
  ];
}

function deDetras(mira: Mira): readonly Solido[] {
  const z = Z.detras;
  const curva = X.virtual - OCHO;
  const pin = X.pin - OCHO / 2;
  return [
    ...puntero('chispa', mira),
    nombre('chispa', 'chispa/puntero', 'PImpl', z),
    ...puntero('fuerza', mira),
    nombre('fuerza', 'fuerza/puntero', 'tipo borrado', z),
    ...ladrillo('virtual/direccion', [curva, PISO, z], 8, 'direccion', mira),
    ...ladrillo('virtual/dato', [curva + OCHO, PISO, z], 4, 'dato', mira),
    relleno('virtual/relleno', 'virtual/dato', [curva + largoDe(12), PISO, z], 4, mira),
    // La tabla de su clase, con la función a la que lleva la dirección.
    letrero('virtual/tabla', 'virtual/direccion', [curva + 2.4, PISO, z - 0.7], 'en()', 1.3),
    ...flecha(
      'virtual/hilo',
      'virtual/direccion',
      [curva + 0.4, PISO + ALTO + 0.2, z + 0.3],
      [curva + 0.7, PISO + 0.4, z - 1],
      { radio: 0.08, arco: 0.5 },
      { ...SUBE, luz: 0 },
    ),
    nombre('virtual', 'virtual/direccion', 'virtual', z),
    ...ladrillo('recurrente/dato', [X.recurrente - TETON, PISO, z], 4, 'dato', mira, { pieza: 'recurrente' }),
    nombre('recurrente', 'recurrente', 'CRTP', z),
    ...ladrillo('pin/direccion', [pin, PISO, z], 8, 'direccion', mira),
    // El estado no ocupa: donde tendría que haber bytes hay un cristal con lo que mide.
    enCuesta(
      caja('pin/estado', 'pin/estado', [X.pin, PISO, z - 0.4], [OCHO, 0.1, 2], 'vidrio', {
        ...SUBE,
        luz: mira.includes('pin/estado') ? 0.5 : 0,
        impresos: [letra('0', 1.4)],
      }),
    ),
    nombre('pin', 'pin/direccion', 'pin', z),
  ];
}

function deDelante(mira: Mira): readonly Solido[] {
  const z = Z.delante;
  const [cuenta, guarda] = [X.cuenta - OCHO, X.guarda - OCHO];
  const activa: V3 = [guarda + OCHO, PISO, z];
  return [
    ...ladrillo('cuenta/a', [cuenta, PISO, z], 8, 'direccion', mira, { pieza: 'cuenta/lados' }),
    ...ladrillo('cuenta/b', [cuenta + OCHO, PISO, z], 8, 'direccion', mira, { pieza: 'cuenta/lados' }),
    nombre('cuenta', 'cuenta/lados', 'a + b', z),
    ...ladrillo('guarda/accion', [guarda, PISO, z], 8, 'direccion', mira),
    ...ladrillo('guarda/activa', activa, 1, 'si', mira),
    relleno('guarda/relleno', 'guarda/activa', activa, 8, mira),
    nombre('guarda', 'guarda/accion', 'guarda', z),
    ...ladrillo('distancia/dato', [X.distancia - OCHO / 2, PISO, z], 8, 'dato', mira, { pieza: 'distancia' }),
    nombre('distancia', 'distancia', 'tipo nuevo', z),
    ...ladrillo('edicion/direccion', [X.edicion - OCHO / 2, PISO, z], 8, 'direccion', mira, {
      pieza: 'edicion',
    }),
    nombre('edicion', 'edicion', 'guardián', z),
  ];
}

const bandeja = (
  id: string,
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  alto: number,
) =>
  caja(id, null, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, alto, z1 - z0], 'carton', {
    tono: alto > PISO ? -0.25 : -0.05,
  });

export const laMesa = (mira: Mira): readonly Solido[] => [
  bandeja('bandeja-monton', [-14.6, 6], [Z.monton - 0.6, Z.monton + 2 * FONDO + 0.6], MONTON),
  letrero('monton/nombre', null, [2.9, MONTON, Z.monton + 2.7], 'montón', 1.35),
  bandeja('bandeja-pila', [-14.6, 15.4], [Z.detras - 2, Z.detras + 3.7], PISO),
  bandeja('bandeja-delante', [-14.6, 15.4], [Z.delante - 0.6, Z.delante + 3.7], PISO),
  ...enElMonton(mira),
  ...deDetras(mira),
  ...deDelante(mira),
];
