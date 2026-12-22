/**
 * Lo que ha hecho un Cortex-M4 emulado con `ejemplos/sin-sistema-operativo/pantalla-en-la-pila` al cambiar de
 * sitio la caja, `quietas` y el principio de la pila. Lo ha ejecutado Unicorn 2.1.4 con un ELF compilado por
 * Clang para cada fila. La SRAM empieza con ruido, y el emulador no tiene MPU.
 */
export interface Observado {
  readonly caja: number;
  readonly quietas: number;
  readonly pila: number;
  /** La dirección que se quiso tocar cuando saltó el fallo; `null` si el programa acabó. */
  readonly fallo: number | null;
  /** Lo que hay en `quietas` al final. */
  readonly enQuietas: number;
  /** Casilla y sentido de la última partícula y de la primera, sin signo. */
  readonly ultima: readonly [number, number];
  readonly primera: readonly [number, number];
}

type Fila = readonly [
  caja: number,
  quietas: number,
  pila: number,
  fallo: number | null,
  enQuietas: number,
  particulas: readonly [number, number, number, number],
];

const FILAS: readonly Fila[] = [
  [0x20000000, 0x20000800, 0x20002000, null, 1, [1, 0, 0, 1]],
  [0x200017f8, 0x20001ff8, 0x200017f8, 0x1ffffff0, 1400187858, [63, 4294967295, 0, 1]],
  [0x20000004, 0x20000000, 0x20002000, null, 1, [0, 0, 0, 1]],
  [0x20000000, 0x20000800, 0x20001f00, 0x20011b98, 0, [65536, 0, 0, 1]],
  [0x20000400, 0x20000000, 0x20002000, 0x20011099, 577090037, [0, 0, 0, 1]],
  [0x20001000, 0x20000000, 0x20001000, 0x1ffff7f8, 577090037, [63, 4294967295, 0, 1]],
  [0x20000800, 0x20000000, 0x20002000, null, 256, [0, 0, 0, 0]],
  [0x20001000, 0x20001800, 0x20002000, null, 256, [0, 0, 0, 0]],
  [0x20001700, 0x20000900, 0x20002000, null, 256, [0, 0, 0, 0]],
  [0x20000000, 0x20001ffc, 0x20001ff8, null, 2, [0, 0, 0, 1]],
  [0x20000100, 0x20000900, 0x20002000, 0x20011c98, 0, [65536, 0, 0, 1]],
  [0x20001800, 0x20000000, 0x20001800, 0x1ffffff8, 577090037, [63, 4294967295, 0, 1]],
  [0x200017fc, 0x20000004, 0x200017f8, 0x1ffffff0, 2444712010, [63, 4294967295, 0, 1]],
  [0x20000a5c, 0x200009a4, 0x20001c30, null, 235, [0, 0, 0, 0]],
  [0x20001124, 0x20000604, 0x20001bb8, null, 234, [0, 0, 0, 0]],
  [0x200012a4, 0x200003b4, 0x20001df8, null, 234, [0, 0, 0, 0]],
  [0x200006dc, 0x20000264, 0x20001740, 0x1fffff38, 2779514584, [63, 4294967295, 0, 1]],
  [0x20000de0, 0x20001ac0, 0x200016f8, 0x1ffffef0, 3308552940, [63, 4294967295, 0, 1]],
  [0x200007b0, 0x200005cc, 0x20001eb0, null, 256, [1, 0, 0, 0]],
  [0x20000d94, 0x200003c8, 0x20001ee8, null, 234, [0, 0, 0, 0]],
  [0x200003f4, 0x20000e48, 0x20001ff0, 0x20010a88, 1, [0, 65536, 0, 1]],
  [0x20001410, 0x200003f4, 0x20001f18, null, 256, [0, 0, 256, 0]],
  [0x20000710, 0x200002f8, 0x20001ec8, null, 256, [0, 0, 0, 0]],
  [0x20000440, 0x20001288, 0x20001c90, 0x200110e8, 0, [0, 0, 0, 1]],
  [0x2000129c, 0x20000c04, 0x20001bd0, null, 235, [0, 0, 0, 0]],
  [0x200001e8, 0x20000d2c, 0x20001dd0, 0x20010d49, 0, [0, 0, 0, 1]],
  [0x20000ee4, 0x20001d00, 0x20001ba8, null, 235, [0, 0, 0, 0]],
  [0x20000934, 0x200004ac, 0x200017c0, 0x1fffffb8, 4189970085, [63, 4294967295, 0, 1]],
  [0x20001060, 0x20001ac0, 0x20001880, null, 256, [0, 0, 0, 0]],
  [0x20000af0, 0x200009b8, 0x20001db0, null, 256, [0, 0, 0, 0]],
  [0x20000d7c, 0x20000280, 0x20001718, 0x1fffff10, 3309371709, [63, 4294967295, 0, 1]],
  [0x200002fc, 0x20001144, 0x20001d70, 0x20010da8, 0, [0, 0, 0, 1]],
  [0x200000b8, 0x20001d8c, 0x20001b88, 0x200115e0, 218495362, [0, 0, 0, 1]],
  [0x200001e0, 0x20000df4, 0x20001a78, 0x20011230, 0, [0, 0, 0, 1]],
  [0x20000420, 0x20000fd8, 0x20001c38, null, 254, [0, 0, 0, 1]],
];

export const EN_EL_EMULADOR: readonly Observado[] = FILAS.map(
  ([caja, quietas, pila, fallo, enQuietas, [ux, uv, px, pv]]) => ({
    caja,
    quietas,
    pila,
    fallo,
    enQuietas,
    ultima: [ux, uv],
    primera: [px, pv],
  }),
);
