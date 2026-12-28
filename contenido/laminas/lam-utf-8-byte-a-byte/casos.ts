/** Lo que ocurre en la mesa en cada paso de cada recorrido. */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import {
  bytesDe,
  bytesQueTocan,
  comoPunto,
  conBytes,
  deCaracter,
  guardar,
  juntando,
  leido,
  leyendo,
  repartido,
} from './reparto.ts';
import type { EstadoDelReparto } from './reparto.ts';

const ENIE = deCaracter('ñ');
const EURO = deCaracter('€');

const CARA = deCaracter('😀');
const NAIRA = deCaracter('₦');
/** El punto de una ruta metido en dos bytes: `c0 ae`. */
const PUNTO_LARGO = conBytes(0x2e, 2, '.');
/** La ñ de Latin-1 es un solo byte, `f1`. En UTF-8 ese byte abre un carácter de cuatro. */
const ENIE_SOLA = conBytes(0b001 << 18, 4);
const LA_O = 0x6f;
/** Lo que pone quien lee donde no hay nada que leer: uno por cada byte que no puede ser el principio de un carácter. */
const NO_SE_LEE = '\uFFFD';

const llega = (estado: EstadoDelReparto, byte: number): EstadoDelReparto => ({
  ...estado,
  sitios: estado.sitios.with(byte, 'entero'),
});
const conLetra = (estado: EstadoDelReparto, letra: string): EstadoDelReparto => ({ ...estado, letra });

/** Los bytes de la ñ tomados por letras de Latin-1, que son las 256 primeras de Unicode. */
function comoLatin1(cuantos: number): EstadoDelReparto {
  const suyos = bytesDe(ENIE).slice(0, cuantos);
  return {
    ...leyendo(ENIE, 'entero', 'entero'),
    sinMarcas: true,
    letra: String.fromCodePoint(...suyos),
    numero: suyos.at(-1)?.toString() ?? '',
  };
}

export const PASOS = {
  'una-enie': guardar('ñ'),
  'una-a': guardar('A'),
  'una-cara': guardar('😀'),
  // No llevan letra: unos no son de ninguna y otros son de alfabetos que no están en este libro.
  'el-ultimo-que-cabe': [0x7f, 0x80, 0x7ff, 0x800, 0xffff, 0x1_0000, 0x10_ffff].map((codigo) =>
    repartido(conBytes(codigo, bytesQueTocan(codigo))),
  ),
  'de-vuelta': [
    leyendo(EURO, 'entero', 'nada', 'nada'),
    leyendo(EURO, 'entero', 'falta', 'falta'),
    juntando(EURO, 1),
    llega(juntando(EURO, 1), 1),
    juntando(EURO, 2),
    llega(juntando(EURO, 2), 2),
    juntando(EURO, 3),
    leido(EURO),
    leido(EURO, '€'),
  ],
  // `f0 9f 98 80`: se cae en el tercero y se retrocede hasta el primero.
  'caer-en-medio': [
    leyendo(CARA, 'falta', 'falta', 'entero', 'falta'),
    leyendo(CARA, 'falta', 'entero', 'entero', 'falta'),
    leyendo(CARA, 'entero', 'entero', 'entero', 'falta'),
    leyendo(CARA, 'entero', 'entero', 'entero', 'entero'),
    leido(CARA, '😀'),
  ],
  'falta-el-ultimo': [
    leyendo(EURO, 'entero', 'falta', 'falta'),
    leyendo(EURO, 'entero', 'entero', 'falta'),
    juntando(EURO, 2),
    { ...juntando(EURO, 2), letra: NO_SE_LEE, numero: comoPunto(0xfffd) },
  ],
  'partida-en-dos': [
    leyendo(ENIE, 'entero', 'falta'),
    conLetra(leyendo(ENIE, 'entero', 'falta'), NO_SE_LEE),
    conLetra(leyendo(ENIE, 'nada', 'entero'), NO_SE_LEE.repeat(2)),
    leyendo(ENIE, 'entero', 'entero'),
    leido(ENIE, 'ñ'),
  ],
  'anio-en-latin-1': [
    leyendo(ENIE_SOLA, 'entero', 'nada', 'nada', 'nada'),
    leyendo(ENIE_SOLA, 'entero', 'falta', 'falta', 'falta'),
    leyendo(ENIE_SOLA, 'entero', { ajeno: LA_O }, 'falta', 'falta'),
    conLetra(leyendo(ENIE_SOLA, 'entero', 'nada', 'nada', 'nada'), `a${NO_SE_LEE}o`),
  ],
  // Lo que se guarda al final ya no es una «ñ»: son las dos letras que se han leído en su lugar.
  'enie-en-latin-1': [
    leyendo(ENIE, 'entero', 'entero'),
    comoLatin1(0),
    comoLatin1(1),
    comoLatin1(2),
    repartido(deCaracter('Ã')),
    repartido(deCaracter('±')),
  ],
  // De `e2 82 ac e2 80 a6` se caen los tres del medio.
  'se-pierden-tres': [
    repartido(EURO),
    leyendo(EURO, 'entero', 'entero', 'falta'),
    leyendo(NAIRA, 'entero', 'entero', 'entero'),
    leido(NAIRA, '₦'),
  ],
  'dos-es': [
    repartido(deCaracter('\u00E9')),
    repartido(deCaracter('e')),
    conLetra(repartido(conBytes(0x301, 2)), 'e\u0301'),
    conLetra(repartido(conBytes(0x301, 2)), '\u00E9e\u0301'),
  ],
  'demasiado-largo': [
    repartido(deCaracter('.')),
    PUNTO_LARGO,
    repartido(PUNTO_LARGO),
    leido(PUNTO_LARGO),
    leido(PUNTO_LARGO, NO_SE_LEE.repeat(2)),
  ],
  'caben-y-no-valen': [
    repartido(conBytes(0xd800, 3)),
    conLetra(repartido(conBytes(0xd800, 3)), NO_SE_LEE.repeat(3)),
    repartido(conBytes(0x11_0000, 4)),
    conLetra(repartido(conBytes(0x11_0000, 4)), NO_SE_LEE.repeat(4)),
  ],
} satisfies Readonly<Record<string, readonly EstadoDelReparto[]>>;

export const estadoDelPaso = (recorrido: string, paso: number): EstadoDelReparto =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso);
