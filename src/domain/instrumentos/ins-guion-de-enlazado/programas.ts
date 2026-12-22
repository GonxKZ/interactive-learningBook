/**
 * Lo que hay dentro de los archivos compilados del capítulo: secciones, tamaños, alineaciones y nombres.
 *
 * Sale de `llvm-readelf` sobre lo que compila Clang 21 con `-Os -ffreestanding` para un Cortex-M4 en los
 * ejemplos `arranque-sin-sistema/preparar`, `una-tabla-de-mas` y `no-cabe`.
 */
import type { SeccionDeEntrada } from './enlace.ts';

export interface Programa {
  readonly entradas: readonly SeccionDeEntrada[];
  /** Los nombres que usan sus funciones y no define ningún archivo. */
  readonly pide: readonly string[];
  /** La casilla y el sentido con que empieza cada partícula. */
  readonly caja: readonly number[];
  /** Cuántos pasos da `main`. */
  readonly pasos: number;
}

const CASILLAS_Y_SENTIDOS: readonly number[] = [0, 1, 3, -1, 7, 1, 9, -1];

const CAJA: Programa = {
  entradas: [
    {
      archivo: 'caja.o',
      nombre: '.text',
      tamano: 82,
      alineacion: 4,
      conBytes: true,
      simbolos: [
        { nombre: 'paso', sitio: 0 },
        { nombre: 'huella_de_la_caja', sitio: 52 },
      ],
    },
    { archivo: 'caja.o', nombre: '.ARM.exidx', tamano: 16, alineacion: 4, conBytes: true, simbolos: [] },
    {
      archivo: 'caja.o',
      nombre: '.data',
      tamano: 32,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'caja', sitio: 0 }],
      palabras: CASILLAS_Y_SENTIDOS,
    },
    {
      archivo: 'main.o',
      nombre: '.text',
      tamano: 46,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'main', sitio: 0 }],
    },
    { archivo: 'main.o', nombre: '.ARM.exidx', tamano: 8, alineacion: 4, conBytes: true, simbolos: [] },
    {
      archivo: 'main.o',
      nombre: '.bss',
      tamano: 8,
      alineacion: 4,
      conBytes: false,
      simbolos: [
        { nombre: 'pasos', sitio: 0 },
        { nombre: 'huella', sitio: 4 },
      ],
    },
    {
      archivo: 'arranque.o',
      nombre: '.text',
      tamano: 86,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'arrancar', sitio: 0 }],
    },
    { archivo: 'arranque.o', nombre: '.ARM.exidx', tamano: 8, alineacion: 4, conBytes: true, simbolos: [] },
    {
      archivo: 'arranque.o',
      nombre: '.vectores',
      tamano: 8,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'vectores', sitio: 0 }],
    },
  ],
  pide: ['ceros_fin', 'ceros_inicio', 'datos_en_flash', 'datos_fin', 'datos_inicio', 'tope_de_la_pila'],
  caja: CASILLAS_Y_SENTIDOS,
  pasos: 10,
};

const CON_PAREDES: Programa = {
  entradas: [
    {
      archivo: 'caja-con-paredes.o',
      nombre: '.text',
      tamano: 82,
      alineacion: 4,
      conBytes: true,
      simbolos: [
        { nombre: 'paso', sitio: 0 },
        { nombre: 'huella_de_la_caja', sitio: 52 },
      ],
    },
    {
      archivo: 'caja-con-paredes.o',
      nombre: '.ARM.exidx',
      tamano: 16,
      alineacion: 4,
      conBytes: true,
      simbolos: [],
    },
    {
      archivo: 'caja-con-paredes.o',
      nombre: '.rodata',
      tamano: 8,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'paredes', sitio: 0 }],
      palabras: [0, 9],
    },
    {
      archivo: 'caja-con-paredes.o',
      nombre: '.data',
      tamano: 32,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'caja', sitio: 0 }],
      palabras: CASILLAS_Y_SENTIDOS,
    },
    {
      archivo: 'main.o',
      nombre: '.text',
      tamano: 46,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'main', sitio: 0 }],
    },
    { archivo: 'main.o', nombre: '.ARM.exidx', tamano: 8, alineacion: 4, conBytes: true, simbolos: [] },
    {
      archivo: 'main.o',
      nombre: '.bss',
      tamano: 8,
      alineacion: 4,
      conBytes: false,
      simbolos: [
        { nombre: 'pasos', sitio: 0 },
        { nombre: 'huella', sitio: 4 },
      ],
    },
    {
      archivo: 'arranque.o',
      nombre: '.text',
      tamano: 86,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'arrancar', sitio: 0 }],
    },
    { archivo: 'arranque.o', nombre: '.ARM.exidx', tamano: 8, alineacion: 4, conBytes: true, simbolos: [] },
    {
      archivo: 'arranque.o',
      nombre: '.vectores',
      tamano: 8,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'vectores', sitio: 0 }],
    },
  ],
  pide: ['ceros_fin', 'ceros_inicio', 'datos_en_flash', 'datos_fin', 'datos_inicio', 'tope_de_la_pila'],
  caja: CASILLAS_Y_SENTIDOS,
  pasos: 10,
};

const RECORRIDO: Programa = {
  entradas: [
    {
      archivo: 'caja.o',
      nombre: '.text',
      tamano: 82,
      alineacion: 4,
      conBytes: true,
      simbolos: [
        { nombre: 'paso', sitio: 0 },
        { nombre: 'huella_de_la_caja', sitio: 52 },
      ],
    },
    { archivo: 'caja.o', nombre: '.ARM.exidx', tamano: 16, alineacion: 4, conBytes: true, simbolos: [] },
    {
      archivo: 'caja.o',
      nombre: '.data',
      tamano: 32,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'caja', sitio: 0 }],
      palabras: CASILLAS_Y_SENTIDOS,
    },
    {
      archivo: 'main-largo.o',
      nombre: '.text',
      tamano: 74,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'main', sitio: 0 }],
    },
    { archivo: 'main-largo.o', nombre: '.ARM.exidx', tamano: 8, alineacion: 4, conBytes: true, simbolos: [] },
    {
      archivo: 'main-largo.o',
      nombre: '.bss',
      tamano: 8408,
      alineacion: 4,
      conBytes: false,
      simbolos: [
        { nombre: 'pasos', sitio: 0 },
        { nombre: 'recorrido', sitio: 4 },
        { nombre: 'huella', sitio: 8404 },
      ],
    },
    {
      archivo: 'arranque.o',
      nombre: '.text',
      tamano: 86,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'arrancar', sitio: 0 }],
    },
    { archivo: 'arranque.o', nombre: '.ARM.exidx', tamano: 8, alineacion: 4, conBytes: true, simbolos: [] },
    {
      archivo: 'arranque.o',
      nombre: '.vectores',
      tamano: 8,
      alineacion: 4,
      conBytes: true,
      simbolos: [{ nombre: 'vectores', sitio: 0 }],
    },
  ],
  pide: ['ceros_fin', 'ceros_inicio', 'datos_en_flash', 'datos_fin', 'datos_inicio', 'tope_de_la_pila'],
  caja: CASILLAS_Y_SENTIDOS,
  pasos: 2100,
};

export const PROGRAMAS = { caja: CAJA, 'con-paredes': CON_PAREDES, recorrido: RECORRIDO } as const;
export type IdDePrograma = keyof typeof PROGRAMAS;
