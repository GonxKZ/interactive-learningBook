/**
 * Nueve objetos hechos con ladrillos en los que cada tetón es un byte. Los de cobre son direcciones, los verdes son
 * datos, los grises los pone `malloc` y donde no hay ladrillo es relleno. Detrás, en alto, está el montón: ahí van los
 * dos que piden memoria, y un hilo lleva a cada uno desde su puntero.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Los ladrillos que se señalan: se levantan y se encienden. */
  readonly mira: readonly string[];
}

export const REPOSO: Estado = { mira: [] };
export const estadoDelPaso = pasosDe<Estado>({
  'una-chispa-por-dentro': [
    // Los otros veinte bytes: el puntero, lo de `malloc` y lo que sobra.
    { mira: ['chispa/puntero', 'chispa/cabecera', 'chispa/relleno'] },
    { mira: ['chispa/cabecera'] },
    { mira: ['fuerza/puntero'] },
    { mira: ['guarda/accion', 'guarda/activa'] },
    // Los doce que quita.
    { mira: ['virtual/direccion', 'virtual/relleno'] },
    { mira: ['distancia'] },
    { mira: ['pin/estado'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Lo que mide un tetón con su aire. Un ladrillo tiene dos filas, así que ocho bytes son cuatro de largo. */
const TETON = 0.75;
const ALTO = 0.85;
const FONDO = 2 * TETON;
const largoDe = (bytes: number): number => Math.ceil(bytes / 2) * TETON;

const DE = {
  direccion: { material: 'cobre', tono: 0 },
  dato: { material: 'laca', tono: 0.35 },
  malloc: { material: 'tungsteno', tono: -0.1 },
  si: { material: 'oro', tono: 0 },
} as const satisfies Readonly<Record<string, { material: Material; tono: number }>>;
type Clase = keyof typeof DE;

/** Un ladrillo con sus tetones. `en` es la esquina de la izquierda y del fondo. */
function ladrillo(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  bytes: number,
  clase: Clase,
  { mira }: Estado,
  senal = pieza,
): readonly Solido[] {
  const { material, tono } = DE[clase];
  const [columnas, filas] = bytes === 1 ? [1, 1] : [bytes / 2, 2];
  const senalado = mira.includes(senal);
  const base = y + (senalado ? 0.55 : 0);
  const mas: Mas = { tono, luz: senalado ? 0.5 : 0, aparte: [0, 1.5, 0] };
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
function relleno(id: string, pieza: string, [x, y, z]: V3, bytes: number, { mira }: Estado): Solido {
  const senalado = mira.includes(id);
  return caja(
    id,
    pieza,
    [x + largoDe(bytes) / 2, y, z + FONDO / 2],
    [largoDe(bytes) - 0.05, senalado ? 0.3 : 0.07, FONDO - 0.05],
    'plastico',
    { tono: 0.15, luz: senalado ? 0.5 : 0, aparte: [0, 1.5, 0] },
  );
}

const PISO = 0.35;
/** El montón está más alto que la pila. */
const MONTON = 1.1;
const chapa = (id: string, pieza: string, [x, y, z]: V3, texto: string, mas: Mas = {}): Solido =>
  caja(id, pieza, [x, y, z], [anchoDeLetra(texto, 1) + 0.4, 0.05, 1.4], 'papel', {
    ...mas,
    impresos: [letra(texto, 1)],
  });

const Z = { monton: -7.4, detras: -1.6, delante: 4.5 } as const;
/** La esquina izquierda de cada uno. */
const X = {
  chispa: -14,
  fuerza: -5.8,
  virtual: 2.8,
  recurrente: 11.4,
  cuenta: -14.2,
  guarda: -7.3,
  pin: -0.2,
  distancia: 5,
  edicion: 11.3,
} as const;
const OCHO = largoDe(8);
/** El nombre es de la pieza que se dice: si fuera del objeto entero, al ir a verlo solo se enfocaría su letrero. */
const nombre = (
  objeto: keyof typeof X,
  pieza: string,
  texto: string,
  { bytes, z }: { readonly bytes: number; readonly z: number },
): Solido =>
  chapa(
    `${objeto}/nombre`,
    pieza,
    [X[objeto] + largoDe(bytes) / 2, PISO, z + FONDO + 1.05],
    texto,
    // Al separarse las piezas, los de la fila de atrás suben con las suyas: si no, los taparía la de delante.
    z === Z.detras ? { aparte: [0, 1.5, 0] } : {},
  );

/** Del puntero a los datos, que empiezan detrás de lo que apunta `malloc`. */
const hilo = (id: string, pieza: string, de: V3, a: V3, encendido: boolean): readonly Solido[] =>
  flecha(id, pieza, de, a, { radio: 0.11, arco: 1.6 }, { luz: encendido ? 0.4 : 0, aparte: [0, 1.5, 0] });

function conPimpl(estado: Estado): readonly Solido[] {
  const { chispa: x } = X;
  const [y, z] = [MONTON, Z.monton];
  const puntero: V3 = [x + largoDe(16) / 2 - OCHO / 2, PISO, Z.detras];
  return [
    ...ladrillo('chispa/puntero', 'chispa/puntero', puntero, 8, 'direccion', estado),
    // De dieciséis en dieciséis bytes, como los reparte `malloc`.
    ...ladrillo('chispa/cabecera', 'chispa/cabecera', [x, y, z], 8, 'malloc', estado),
    ...ladrillo('chispa/dentro-0', 'chispa/dentro', [x + OCHO, y, z], 8, 'dato', estado),
    ...ladrillo('chispa/dentro-1', 'chispa/dentro', [x, y, z + FONDO], 12, 'dato', estado),
    relleno('chispa/relleno', 'chispa/relleno', [x + largoDe(12), y, z + FONDO], 4, estado),
    ...hilo(
      'chispa/hilo',
      'chispa/puntero',
      [puntero[0] + OCHO / 2, PISO + ALTO + 0.2, puntero[2] + 0.4],
      [x + OCHO + 0.4, y + ALTO + 0.2, z + 0.8],
      estado.mira.includes('chispa/puntero'),
    ),
    nombre('chispa', 'chispa/puntero', 'PImpl', { bytes: 16, z: Z.detras }),
  ];
}

function conElTipoBorrado(estado: Estado): readonly Solido[] {
  const { fuerza: x } = X;
  const [y, z] = [MONTON, Z.monton + FONDO];
  const puntero: V3 = [x + largoDe(16) / 2 - OCHO / 2, PISO, Z.detras];
  const senalada = 'fuerza/puntero';
  return [
    ...ladrillo('fuerza/puntero', 'fuerza/puntero', puntero, 8, 'direccion', estado),
    ...ladrillo('fuerza/direccion', 'fuerza/direccion', [x, y, z], 8, 'direccion', estado, senalada),
    ...ladrillo('fuerza/peso', 'fuerza/peso', [x + OCHO, y, z], 4, 'dato', estado, senalada),
    relleno('fuerza/relleno', 'fuerza/peso', [x + largoDe(12), y, z], 4, estado),
    ...hilo(
      'fuerza/hilo',
      'fuerza/puntero',
      [puntero[0] + OCHO / 2, PISO + ALTO + 0.2, puntero[2] + 0.4],
      [x + 0.5, y + ALTO + 0.2, z + 0.9],
      estado.mira.includes(senalada),
    ),
    nombre('fuerza', 'fuerza/puntero', 'tipo borrado', { bytes: 16, z: Z.detras }),
  ];
}

function curvas(estado: Estado): readonly Solido[] {
  const { virtual: x, recurrente } = X;
  const z = Z.detras;
  // La tabla de su clase, con la función a la que lleva la dirección.
  const tabla = caja(
    'virtual/tabla',
    'virtual/direccion',
    [x + 2.1, PISO, z - 2.2],
    [4.2, 0.12, 1.5],
    'papel',
    { aparte: [0, 1.5, 0], impresos: [letra('en()', 1, [0.55, 0])] },
  );
  return [
    ...ladrillo('virtual/direccion', 'virtual/direccion', [x, PISO, z], 8, 'direccion', estado),
    ...ladrillo('virtual/dato', 'virtual/dato', [x + OCHO, PISO, z], 4, 'dato', estado),
    relleno('virtual/relleno', 'virtual/dato', [x + largoDe(12), PISO, z], 4, estado),
    tabla,
    ...flecha(
      'virtual/hilo',
      'virtual/direccion',
      [x + 0.6, PISO + ALTO + 0.2, z + 0.3],
      [x + 0.6, PISO + 0.16, z - 2.1],
      { radio: 0.08, arco: 0.5 },
      { luz: 0, aparte: [0, 1.5, 0] },
    ),
    nombre('virtual', 'virtual/direccion', 'virtual', { bytes: 16, z }),
    ...ladrillo('recurrente/dato', 'recurrente', [recurrente, PISO, z], 4, 'dato', estado),
    nombre('recurrente', 'recurrente', 'CRTP', { bytes: 4, z }),
  ];
}

function deDelante(estado: Estado): readonly Solido[] {
  const z = Z.delante;
  const { cuenta, guarda, pin, distancia, edicion } = X;
  const activa: V3 = [guarda + OCHO, PISO, z];
  return [
    ...ladrillo('cuenta/a', 'cuenta/lados', [cuenta, PISO, z], 8, 'direccion', estado),
    ...ladrillo('cuenta/b', 'cuenta/lados', [cuenta + OCHO, PISO, z], 8, 'direccion', estado),
    nombre('cuenta', 'cuenta/lados', 'a + b', { bytes: 16, z }),
    ...ladrillo('guarda/accion', 'guarda/accion', [guarda, PISO, z], 8, 'direccion', estado),
    ...ladrillo('guarda/activa', 'guarda/activa', activa, 1, 'si', estado),
    relleno('guarda/relleno', 'guarda/activa', activa, 8, estado),
    nombre('guarda', 'guarda/accion', 'guarda', { bytes: 16, z }),
    ...ladrillo('pin/direccion', 'pin/direccion', [pin, PISO, z], 8, 'direccion', estado),
    // El estado no ocupa: hay un nombre y, donde tendría que haber bytes, el fondo de la caja.
    caja(
      'pin/estado',
      'pin/estado',
      [pin + OCHO / 2, PISO + (estado.mira.includes('pin/estado') ? 0.5 : 0), z - 1.7],
      [OCHO, 0.1, 1.45],
      'vidrio',
      { aparte: [0, 1.5, 0], luz: estado.mira.includes('pin/estado') ? 0.5 : 0, impresos: [letra('0', 1.1)] },
    ),
    nombre('pin', 'pin/direccion', 'pin', { bytes: 8, z }),
    ...ladrillo('distancia/dato', 'distancia', [distancia, PISO, z], 8, 'dato', estado),
    nombre('distancia', 'distancia', 'tipo nuevo', { bytes: 8, z }),
    ...ladrillo('edicion/direccion', 'edicion', [edicion, PISO, z], 8, 'direccion', estado),
    nombre('edicion', 'edicion', 'guardián', { bytes: 8, z }),
  ];
}

function solidosDe(estado: Estado): readonly Solido[] {
  const [primero, segundo, tercero] = [conPimpl(estado), conElTipoBorrado(estado), curvas(estado)];
  const cuarto = deDelante(estado);
  const ancho = 30;
  return [
    caja('pila-de-detras', null, [0.4, 0, Z.detras + 0.6], [ancho, PISO, 6.2], 'carton', { tono: -0.05 }),
    caja('pila-de-delante', null, [0.4, 0, Z.delante + 0.8], [ancho, PISO, 5.6], 'carton', { tono: -0.05 }),
    bandeja(
      'monton',
      null,
      [...primero, ...segundo].filter(({ en, forma }) => forma === 'caja' && en[2] < -4),
      { margen: 0.6, grosor: MONTON - PISO },
      { tono: -0.25 },
    ),
    ...primero,
    ...segundo,
    ...tercero,
    ...cuarto,
  ];
}
const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 44 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
