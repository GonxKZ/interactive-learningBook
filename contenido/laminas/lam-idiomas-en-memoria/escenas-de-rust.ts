/**
 * Los objetos de Rust mirados de cerca. Hay una función por escena, y recibe lo que cambia de un paso a otro.
 *
 * Las direcciones son las tres últimas cifras de una ejecución de los ejemplos del capítulo, con rustc 1.98 en x86-64.
 */
import { huella, sobran, trozo } from './de-cerca.ts';
import type { Bandeja, Cosa, Escena } from './de-cerca.ts';

// — El pin con su estado ———————————————————————————————————————————————————————————————————————————————————————————

/** Los ocho bits de abajo del registro, del 7 al 0. Los otros veinticuatro no se usan en el ejemplo. */
export const BITS = { leido: 5, alto: 4, salida: 1 } as const;
const placa = (registro: number): Bandeja => ({
  id: 'placa',
  pieza: 'pin',
  filas: ['baja'],
  rotulos: [
    ['leído', 3.9],
    ['alto', 7.5],
    ['salida', 13],
  ],
  cosas: Array.from({ length: 8 }, (_, i) => {
    const bit = 7 - i;
    return trozo(`bit-${String(bit)}`, 'pin', 'numero', [0, 2 * i, 2], String((registro >> bit) & 1));
  }),
});
const elEstado = (fila: number, nombre: string, id = 'pin/estado'): Cosa =>
  trozo(id, 'pin/estado', 'vidrio', [fila, 8.4, 7.6], nombre, '0 bytes');
const suDireccion = (fila: number, nombre: string, id = 'pin/direccion'): Cosa =>
  trozo(id, 'pin/direccion', 'direccion', [fila, 0, 8], nombre, '…504');

export const elPin = ({
  registro,
  estado,
  ficha,
  luces,
}: {
  readonly registro: number;
  readonly estado: 'Entrada' | 'Salida';
  /** Lo que se le pide y lo que contesta. */
  readonly ficha: readonly [string, string];
  readonly luces: readonly string[];
}): Escena => ({
  bandejas: [
    placa(registro),
    {
      id: 'pila',
      pieza: 'pin',
      filas: ['alta', 'alta'],
      rotulos: [
        ['pin', 3],
        ['8 bytes', 13],
      ],
      cosas: [
        suDireccion(0, 'registro'),
        elEstado(0, estado),
        trozo('ficha', 'pin', 'papel', [1, 0, 16], ...ficha),
      ],
    },
  ],
  hilos: [{ id: 'pin/hilo', pieza: 'pin/direccion', de: ['pin/direccion', 0.15], a: ['bit-7', 0.15] }],
  luces,
});

/** Dos pines hechos con el mismo registro, que es lo que se promete no hacer. */
export const dosPines = ({
  registro,
  uno,
  ficha,
  luces,
}: {
  readonly registro: number;
  readonly uno: 'Entrada' | 'Salida';
  readonly ficha: readonly [string, string];
  readonly luces: readonly string[];
}): Escena => ({
  bandejas: [
    placa(registro),
    {
      id: 'pila',
      pieza: 'pin',
      filas: ['alta', 'alta', 'alta'],
      rotulos: [],
      cosas: [
        suDireccion(0, 'uno'),
        elEstado(0, uno),
        suDireccion(1, 'otro', 'pin/direccion-2'),
        elEstado(1, 'Entrada', 'pin/estado-2'),
        trozo('ficha', 'pin', 'papel', [2, 0, 16], ...ficha),
      ],
    },
  ],
  hilos: [
    { id: 'pin/hilo', pieza: 'pin/direccion', de: ['pin/direccion', 0.15], a: ['bit-7', 0.15] },
    { id: 'pin/hilo-2', pieza: 'pin/direccion', de: ['pin/direccion-2', 0.5], a: ['bit-7', 0.5] },
  ],
  luces,
});

/** El mismo pin en C++, donde una clase vacía ocupa un byte y arrastra su relleno. */
export const elPinEnCpp = (conAtributo: boolean, luces: readonly string[]): Escena => ({
  bandejas: [
    placa(0),
    {
      id: 'pila',
      pieza: 'pin',
      filas: ['alta', 'baja'],
      rotulos: [
        [conAtributo ? '8 bytes' : '16 bytes', 3.4],
        ['estado', 9.4],
      ],
      cosas: [
        suDireccion(0, 'registro'),
        ...(conAtributo
          ? [elEstado(0, 'Entrada')]
          : [
              trozo('pin/estado', 'pin/estado', 'marca', [0, 8, 1]),
              sobran('pin/relleno', 'pin/estado', [0, 9, 7]),
            ]),
        trozo('ficha', 'pin', 'papel', [1, 0, 16], conAtributo ? '[[no_unique_address]]' : 'Entrada estado;'),
      ],
    },
  ],
  hilos: [{ id: 'pin/hilo', pieza: 'pin/direccion', de: ['pin/direccion', 0.15], a: ['bit-7', 0.15] }],
  luces,
});

// — El tipo nuevo —————————————————————————————————————————————————————————————————————————————————————————————————

export const sumarDistancias = ({
  tipos: [deAPie, enCoche, deLaSuma],
  coche,
  suma,
  luces,
}: {
  /** El de cada sumando y, si compila, el de la suma. */
  readonly tipos: readonly [deAPie: string, enCoche: string, deLaSuma?: string];
  readonly coche: readonly [string, string];
  readonly suma: string;
  readonly luces: readonly string[];
}): Escena => ({
  bandejas: [
    {
      id: 'suma',
      pieza: 'distancia',
      filas: ['alta'],
      rotulos: deLaSuma === undefined ? [] : [[deLaSuma, 8]],
      cosas: [trozo('suma', 'distancia', deLaSuma === undefined ? 'papel' : 'dato', [0, 4, 8], 'suma', suma)],
    },
    {
      id: 'sumandos',
      pieza: 'distancia',
      filas: ['alta'],
      rotulos: [
        [deAPie, 4],
        [enCoche, 12],
      ],
      cosas: [
        trozo('distancia/dato', 'distancia', 'dato', [0, 0, 8], 'a_pie', '3,5'),
        trozo('distancia/otro', 'distancia', 'dato', [0, 8, 8], ...coche),
      ],
    },
  ],
  luces,
});

// — El guardián ———————————————————————————————————————————————————————————————————————————————————————————————————

const conSigno = (numero: number): string => String(numero).replace('-', '−');

export const laEdicion = ({
  chispas,
  caja,
  guardian = true,
  ficha,
  luces,
}: {
  /** Dónde está cada una. */
  readonly chispas: readonly number[];
  readonly caja: readonly [desde: number, hasta: number];
  /** Si sigue vivo. */
  readonly guardian?: boolean;
  readonly ficha: readonly string[];
  readonly luces: readonly string[];
}): Escena => ({
  bandejas: [
    { id: 'suelo', pieza: 'edicion', filas: ['alta'], rotulos: [], cosas: [] },
    {
      id: 'escena',
      pieza: 'edicion',
      filas: ['alta'],
      rotulos: [
        ['escena', 3],
        ['caja', 12],
      ],
      cosas: [
        trozo('escena/chispas', 'edicion', 'papel', [0, 0, 7.6], 'chispas', String(chispas.length)),
        trozo('escena/desde', 'edicion', 'dato', [0, 8, 4], 'desde', conSigno(caja[0])),
        trozo('escena/hasta', 'edicion', 'dato', [0, 12, 4], 'hasta', conSigno(caja[1])),
      ],
    },
    {
      id: 'pila',
      pieza: 'edicion',
      filas: ['alta'],
      rotulos: [
        ['guardián', 3.6],
        ['8 bytes', 13],
      ],
      cosas: [
        guardian
          ? trozo('edicion/direccion', 'edicion', 'direccion', [0, 0, 8], 'escena', '…4a8')
          : huella('edicion/direccion', 'edicion', [0, 0, 8]),
        trozo('ficha', 'edicion', 'papel', [0, 8.4, 7.6], ...ficha),
      ],
    },
  ],
  hilos: guardian
    ? [{ id: 'edicion/hilo', pieza: 'edicion', de: ['edicion/direccion', 0.15], a: ['escena/chispas', 0.15] }]
    : [],
  suelo: { pieza: 'edicion', bandeja: 'suelo', fila: 0, chispas, caja },
  luces,
});
