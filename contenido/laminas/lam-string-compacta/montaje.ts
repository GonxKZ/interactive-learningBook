/**
 * Los dos objetos de un texto, a la misma escala: ocho bytes por fila, tres filas cada uno. El array empieza justo
 * delante de `value`, que es quien dice dónde está. Las letras son tipos de imprenta puestos encima de sus bytes. En
 * `año` cada tipo ocupa un byte, y en `5€`, dos.
 *
 * Los bytes, el `coder`, la longitud, el relleno y el hash se calculan aquí a partir del texto.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'leer-la-segunda-letra': ['variable', 'texto/coder', 'texto/value', 'array/longitud', 'array/letras'],
  'con-un-euro': ['array/letras', 'texto/coder', 'array/longitud', 'array/relleno', 'texto'],
  'como-clave-de-un-mapa': ['texto/hash', 'texto/es-cero', 'array/letras', 'texto/hash'],
} as const;
type Recorrido = keyof typeof RECORRIDOS;
type Tocada = (typeof RECORRIDOS)[Recorrido][number];

export interface Estado {
  readonly texto: 'año' | '5€';
  /** Si el hash ya se ha guardado. */
  readonly conHash: boolean;
  /** Qué letras se están leyendo: una, por su posición, o todas para sacar de ellas el hash. */
  readonly lee: number | 'todas' | null;
  readonly toca: Tocada | null;
}
export const REPOSO: Estado = { texto: 'año', conHash: false, lee: null, toca: null };
const leeEn = (recorrido: Recorrido, paso: number): Estado['lee'] => {
  if (recorrido === 'leer-la-segunda-letra') return paso === 4 ? 1 : null;
  return recorrido === 'como-clave-de-un-mapa' && paso === 2 ? 'todas' : null;
};
export const estadoDelPaso = ((nombre, paso) => {
  const recorrido = suRecorrido(RECORRIDOS, nombre);
  return {
    texto: recorrido === 'con-un-euro' ? '5€' : 'año',
    conHash: recorrido === 'como-clave-de-un-mapa' && paso === 3,
    lee: leeEn(recorrido, paso),
    toca: suPaso(RECORRIDOS[recorrido], paso),
  };
}) satisfies EstadoDelPaso<Estado>;

/* ---- El texto ---- */

const unidadesDe = (texto: string): readonly number[] =>
  Array.from({ length: texto.length }, (_, i) => texto.charCodeAt(i));

/** Cómo lo guarda la biblioteca: si alguna unidad no cabe en un byte, todas ocupan dos. */
export function guardado(texto: string) {
  const unidades = unidadesDe(texto);
  const coder = unidades.every((una) => una < 256) ? 0 : 1;
  const bytes = unidades.flatMap((una) => (coder === 0 ? [una] : [una % 256, Math.floor(una / 256)]));
  return {
    coder,
    bytes,
    relleno: (8 - (bytes.length % 8)) % 8,
    hash: unidades.reduce((van, una) => (31 * van + una) | 0, 0),
  };
}
const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');

/* ---- La mesa ---- */

const SUELO = 0.5;
const ALTO = 0.9;
/** Lo que no guarda nada se queda más bajo que lo demás. */
const VACIO = 0.3;
/** Lo que mide un byte a lo ancho, y lo que se quita para que se vea dónde acaba cada campo. */
const [BYTE, RENDIJA] = [2.9, 0.14];
const FILA = 2.8;
/** La última fila del array es más honda: detrás van los tipos y delante, sus bytes. */
const FILA_DE_LETRAS = 4.6;
type Objeto = 'texto' | 'array';
/** Dónde empieza el byte 0 de cada objeto: su borde izquierdo y el de atrás. */
const ORIGEN: Readonly<Record<Objeto, readonly [x: number, z: number]>> = {
  texto: [-18.2, -10.9],
  array: [-7.1, 1.3],
};

/** El centro de unos bytes seguidos y lo que ocupan, dentro de su fila. */
const tramo = (
  objeto: Objeto,
  primero: number,
  cuantos: number,
): { readonly x: number; readonly ancho: number } => ({
  x: ORIGEN[objeto][0] + ((primero % 8) + cuantos / 2) * BYTE,
  ancho: cuantos * BYTE - RENDIJA,
});
/** El centro de una fila de un objeto, por su primer byte. */
const filaDe = (objeto: Objeto, primero: number): number =>
  ORIGEN[objeto][1] + (Math.floor(primero / 8) + 0.5) * FILA;

interface Campo extends Mas {
  readonly primero: number;
  readonly cuantos: number;
  readonly alto?: number;
  readonly material?: Material;
}
/** Un campo, del byte en el que empieza a los que ocupa. */
function campo(
  id: string,
  pieza: string,
  objeto: Objeto,
  { primero, cuantos, alto = ALTO, material = 'papel', ...mas }: Campo,
): Solido {
  const { x, ancho } = tramo(objeto, primero, cuantos);
  return caja(id, pieza, [x, SUELO, filaDe(objeto, primero)], [ancho, alto, FILA - RENDIJA], material, {
    aparte: [0, 1.4, 0],
    ...mas,
  });
}
/** La cabecera son doce bytes seguidos, y al llegar al octavo se cambia de fila. */
const cabecera = (objeto: Objeto, clase: string): readonly Solido[] => [
  campo(`${objeto}/cabecera/0`, `${objeto}/cabecera`, objeto, {
    primero: 0,
    cuantos: 8,
    material: 'aluminio',
    impresos: [letra('cabecera', CUERPO, [-5.1, 0], enLlano), letra(clase, 2.2, [5.6, 0])],
  }),
  campo(`${objeto}/cabecera/8`, `${objeto}/cabecera`, objeto, {
    primero: 8,
    cuantos: 4,
    material: 'aluminio',
  }),
];

const CUERPO = 2.05;
/** Para lo que se escribe fuera de los campos. */
const [MENUDO, AL_PIE] = [1.4, 1.25];
const enLlano = { letra: 'interfaz' } as const;

/** La bandeja de un objeto, y a su izquierda, una regla con el número del primer byte de cada fila. */
function bandejaDe(
  objeto: Objeto,
  {
    hondo,
    delante = 0.4,
    luz = 0,
  }: { readonly hondo: number; readonly delante?: number; readonly luz?: number },
): readonly Solido[] {
  const [atras, margen] = [0.4, 2.7];
  const [izquierda, detras] = ORIGEN[objeto];
  const fondo = hondo + atras + delante;
  const z = detras - atras + fondo / 2;
  return [
    caja(
      objeto,
      objeto,
      [izquierda + 4 * BYTE - margen / 2 + 0.25, 0, z],
      [8 * BYTE + margen + 0.5, SUELO, fondo],
      'carton',
      { luz },
    ),
    caja(
      `regla/${objeto}`,
      null,
      [izquierda - margen / 2 - 0.1, SUELO, detras + hondo / 2],
      [margen - 0.6, 0.08, hondo],
      'papel',
      {
        impresos: [0, 8, 16].map((primero) =>
          letra(String(primero), MENUDO, [-0.1, filaDe(objeto, primero) - detras - hondo / 2]),
        ),
      },
    ),
  ];
}

/* ---- El `String` ---- */

function texto(estado: Estado): readonly Solido[] {
  const { toca, conHash } = estado;
  const { coder, hash } = guardado(estado.texto);
  const luz = (pieza: Tocada): number => (toca === pieza ? 1 : 0);
  const delante = 1.9;
  /** El nombre de un campo en el que no cabe, delante de él. */
  const alPie = (pieza: string, nombre: string, x: number): Solido =>
    caja(
      `${pieza}/nombre`,
      pieza,
      [x, SUELO, borde + 0.95],
      [0.62 * AL_PIE * nombre.length + 0.2, 0.05, 1.5],
      'carton',
      {
        impresos: [letra(nombre, AL_PIE)],
        aparte: [0, 0.5, 0],
      },
    );
  const [deCoder, deValue] = [tramo('texto', 16, 1), tramo('texto', 20, 1)];
  const borde = filaDe('texto', 16) + FILA / 2;
  return [
    ...bandejaDe('texto', { hondo: 3 * FILA, delante, luz: luz('texto') }),
    alPie('texto/coder', 'coder', deCoder.x + 0.8),
    alPie('texto/es-cero', 'hashIsZero', deCoder.x + 7),
    ...cabecera('texto', 'String'),
    campo('texto/hash', 'texto/hash', 'texto', {
      primero: 12,
      cuantos: 4,
      luz: luz('texto/hash'),
      impresos: [conHash ? letra(`hash ${String(hash)}`, 1.6) : letra('hash 0', CUERPO, [-1, 0])],
    }),
    campo('texto/coder', 'texto/coder', 'texto', {
      primero: 16,
      cuantos: 1,
      material: 'oro',
      luz: luz('texto/coder'),
      impresos: [letra(String(coder), CUERPO)],
    }),
    campo('texto/es-cero', 'texto/es-cero', 'texto', {
      primero: 17,
      cuantos: 1,
      luz: luz('texto/es-cero'),
      impresos: [letra('no', CUERPO, [0, 0], enLlano)],
    }),
    campo('texto/hueco', 'texto/hueco', 'texto', {
      primero: 18,
      cuantos: 2,
      alto: VACIO,
      material: 'plastico',
      aparte: [0, 0.5, 0],
    }),
    campo('texto/value', 'texto/value', 'texto', {
      primero: 20,
      cuantos: 4,
      material: 'cobre',
      luz: luz('texto/value'),
      impresos: [letra('value', CUERPO, [1, 0])],
    }),
    ...flecha(
      'texto/value/al-array',
      'texto/value',
      [deValue.x + 1.1, SUELO + ALTO, borde - 0.5],
      [ORIGEN.array[0] + 0.8, SUELO + ALTO + 0.4, ORIGEN.array[1] + 0.7],
      { radio: 0.2, arco: 1.1 },
      { luz: luz('texto/value') },
    ),
    // De este byte sale lo que mide cada letra.
    tarjeta(
      'texto/coder/quiere-decir',
      'texto/coder',
      [ORIGEN.array[0] - 9.5, 0, DE_LAS_LETRAS.medio - 0.9],
      {
        renglones: [coder === 0 ? '1 byte' : '2 bytes', 'por letra'],
        cuerpo: CUERPO,
        fondo: 7.2,
        material: 'oro',
        ...enLlano,
      },
      { luz: luz('texto/coder'), aparte: [0, 0.8, 0] },
    ),
    ...flecha(
      'texto/coder/al-letrero',
      'texto/coder',
      [deCoder.x - 1.1, SUELO + ALTO, borde - 0.5],
      [deCoder.x - 1.9, 0.8, DE_LAS_LETRAS.medio - 3.9],
      { radio: 0.2, arco: 1.6, material: 'oro' },
      { luz: luz('texto/coder') },
    ),
    ...flecha(
      'texto/coder/a-las-letras',
      'texto/coder',
      [ORIGEN.array[0] - 3.9, 0.4, DE_LAS_LETRAS.bytes],
      [ORIGEN.array[0] - 0.3, SUELO + 0.6, DE_LAS_LETRAS.bytes],
      { radio: 0.2, arco: 0.7, material: 'oro' },
      { luz: luz('texto/coder') },
    ),
  ];
}

/* ---- El array ---- */

const TIPO = { alto: 1.5, fondo: 2.2 } as const;
/** En la fila de las letras, los tipos van detrás y los bytes asoman por delante. */
const DE_LAS_LETRAS = {
  medio: ORIGEN.array[1] + 2 * FILA + FILA_DE_LETRAS / 2,
  tipos: ORIGEN.array[1] + 2 * FILA + 0.1 + TIPO.fondo / 2,
  bytes: ORIGEN.array[1] + 2 * FILA + 3.48,
} as const;

function array(estado: Estado): readonly Solido[] {
  const { toca, lee } = estado;
  const { coder, bytes, relleno } = guardado(estado.texto);
  const luz = (pieza: Tocada): number => (toca === pieza ? 1 : 0);
  const porLetra = coder + 1;
  const seLee = (posicion: number): boolean =>
    toca === 'array/letras' && (typeof lee !== 'number' || lee === posicion);
  const { medio } = DE_LAS_LETRAS;
  const deLaFila = (
    primero: number,
    cuantos: number,
    alto = ALTO,
  ): { readonly en: V3; readonly mide: V3 } => {
    const { x, ancho } = tramo('array', primero, cuantos);
    return { en: [x, SUELO, medio], mide: [ancho, alto, FILA_DE_LETRAS - RENDIJA] };
  };
  const alFinal = deLaFila(16 + bytes.length, relleno, VACIO);
  return [
    ...bandejaDe('array', { hondo: 2 * FILA + FILA_DE_LETRAS }),
    ...cabecera('array', 'byte[]'),
    campo('array/longitud', 'array/longitud', 'array', {
      primero: 12,
      cuantos: 4,
      luz: luz('array/longitud'),
      impresos: [letra(`longitud ${String(bytes.length)}`, CUERPO, [0, 0], enLlano)],
    }),
    ...bytes.map((byte, i) => {
      const { en, mide } = deLaFila(16 + i, 1);
      return caja(`array/byte/${String(i)}`, 'array/letras', en, mide, 'papel', {
        luz: seLee(Math.floor(i / porLetra)) ? 1 : 0,
        aparte: [0, 1.4, 0],
        impresos: [letra(enHexadecimal(byte), CUERPO, [0, DE_LAS_LETRAS.bytes - medio])],
      });
    }),
    ...Array.from(estado.texto, (cual, i) => {
      const { x, ancho } = tramo('array', 16 + i * porLetra, porLetra);
      // El que se está leyendo se levanta de su sitio.
      const sube = lee === i ? 1.1 : 0;
      return caja(
        `array/tipo/${String(i)}`,
        'array/letras',
        [x, SUELO + ALTO + sube, DE_LAS_LETRAS.tipos],
        [ancho - 0.25, TIPO.alto, TIPO.fondo],
        'estaño',
        { luz: seLee(i) ? 1 : 0, aparte: [0, 3, 0], impresos: [letra(cual, 2.3, [0, 0], enLlano)] },
      );
    }),
    caja('array/relleno', 'array/relleno', alFinal.en, alFinal.mide, 'plastico', {
      luz: luz('array/relleno'),
      aparte: [0, 0.5, 0],
      impresos: [letra('sin usar', CUERPO, [0, 0], { ...enLlano, tinta: 'claro' })],
    }),
    ...cuenta(estado),
  ];
}

/** Para calcular el hash hay que pasar por todas las letras, y de cada una sale un hilo. */
function cuenta(estado: Estado): readonly Solido[] {
  const porLetra = guardado(estado.texto).coder + 1;
  const hash = tramo('texto', 12, 4);
  const tendida = estado.lee === 'todas';
  const alto = SUELO + ALTO + TIPO.alto;
  return Array.from(estado.texto).flatMap((_, i) =>
    flecha(
      `cuenta/${String(i)}`,
      'array/letras',
      // Recogido, espera dentro de su tipo.
      [tramo('array', 16 + i * porLetra, porLetra).x, tendida ? alto : alto - 0.6, DE_LAS_LETRAS.tipos - 0.8],
      // Al borde derecho del campo, donde no hay nada escrito.
      [hash.x + hash.ancho / 2 - 1.9 + i * 0.75, SUELO + ALTO + 0.25, filaDe('texto', 12) + 0.6],
      { radio: 0.18, arco: 2.4, tendida },
      { luz: tendida ? 1 : 0 },
    ),
  );
}

/* ---- La variable ---- */

function variable({ toca }: Estado): readonly Solido[] {
  const [x, z] = [ORIGEN.texto[0] - 4.9, filaDe('texto', 0)];
  const luz = toca === 'variable' ? 1 : 0;
  return [
    caja('variable', 'variable', [x, 0, z], [3, 1.1, 3], 'cobre', { luz, impresos: [letra('s', 2.4)] }),
    ...flecha(
      'variable/al-texto',
      'variable',
      [x + 1, 1.1, z],
      [ORIGEN.texto[0] + 0.7, SUELO + ALTO + 0.4, z],
      { radio: 0.2, arco: 1.1 },
      { luz },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...texto(estado),
  ...array(estado),
  ...variable(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 54 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
