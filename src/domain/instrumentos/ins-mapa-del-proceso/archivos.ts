/**
 * Los números de verdad. Salen de `readelf -lW` y de `/proc/self/maps`, y los reunió
 * `pruebas/mapa-del-proceso/observar.ts` con GCC 15.2, glibc 2.43 y Linux 7.0 en x86-64.
 * `pruebas/mapa-del-proceso/contraste.prueba.ts` exige que coincidan con lo que se guardó.
 */

/** Cómo se enlazó `mapa.c`: sin opciones, con `-z norelro` o con `-static`. */
export type Forma = 'dinamico' | 'sin-relro' | 'estatico';

/** Un segmento `LOAD`. */
export interface Carga {
  readonly desplazamiento: number;
  readonly direccion: number;
  readonly enArchivo: number;
  readonly enMemoria: number;
  readonly permisos: 'R' | 'RE' | 'RW';
}

export interface Ejecutable {
  readonly cargas: readonly Carga[];
  /** El tramo que hay que cerrar a la escritura cuando esté todo resuelto. */
  readonly relro: { readonly direccion: number; readonly tamano: number } | null;
}

export const PROGRAMAS: Readonly<Record<Forma, Ejecutable>> = {
  dinamico: {
    cargas: [
      { desplazamiento: 0x0, direccion: 0x0, enArchivo: 0x768, enMemoria: 0x768, permisos: 'R' },
      { desplazamiento: 0x1000, direccion: 0x1000, enArchivo: 0x329, enMemoria: 0x329, permisos: 'RE' },
      { desplazamiento: 0x2000, direccion: 0x2000, enArchivo: 0x188, enMemoria: 0x188, permisos: 'R' },
      { desplazamiento: 0x2d90, direccion: 0x3d90, enArchivo: 0x280, enMemoria: 0x288, permisos: 'RW' },
    ],
    relro: { direccion: 0x3d90, tamano: 0x270 },
  },
  'sin-relro': {
    cargas: [
      { desplazamiento: 0x0, direccion: 0x0, enArchivo: 0x730, enMemoria: 0x730, permisos: 'R' },
      { desplazamiento: 0x1000, direccion: 0x1000, enArchivo: 0x329, enMemoria: 0x329, permisos: 'RE' },
      { desplazamiento: 0x2000, direccion: 0x2000, enArchivo: 0x188, enMemoria: 0x188, permisos: 'R' },
      { desplazamiento: 0x2188, direccion: 0x3188, enArchivo: 0x280, enMemoria: 0x288, permisos: 'RW' },
    ],
    relro: null,
  },
  estatico: {
    cargas: [
      { desplazamiento: 0x0, direccion: 0x400000, enArchivo: 0x4f8, enMemoria: 0x4f8, permisos: 'R' },
      { desplazamiento: 0x1000, direccion: 0x401000, enArchivo: 0xa47cd, enMemoria: 0xa47cd, permisos: 'RE' },
      { desplazamiento: 0xa6000, direccion: 0x4a6000, enArchivo: 0x27270, enMemoria: 0x27270, permisos: 'R' },
      { desplazamiento: 0xce128, direccion: 0x4ce128, enArchivo: 0x5918, enMemoria: 0xb140, permisos: 'RW' },
    ],
    relro: { direccion: 0x4ce128, tamano: 0x3ed8 },
  },
};

export const ENLAZADOR: Ejecutable = {
  cargas: [
    { desplazamiento: 0x0, direccion: 0x0, enArchivo: 0xd40, enMemoria: 0xd40, permisos: 'R' },
    { desplazamiento: 0x1000, direccion: 0x1000, enArchivo: 0x2e175, enMemoria: 0x2e175, permisos: 'RE' },
    { desplazamiento: 0x30000, direccion: 0x30000, enArchivo: 0xa780, enMemoria: 0xa780, permisos: 'R' },
    { desplazamiento: 0x3b5a0, direccion: 0x3b5a0, enArchivo: 0x22ac, enMemoria: 0x2d40, permisos: 'RW' },
  ],
  relro: { direccion: 0x3b5a0, tamano: 0x1a60 },
};

export const BIBLIOTECA: Ejecutable = {
  cargas: [
    { desplazamiento: 0x0, direccion: 0x0, enArchivo: 0x279f8, enMemoria: 0x279f8, permisos: 'R' },
    { desplazamiento: 0x28000, direccion: 0x28000, enArchivo: 0x197999, enMemoria: 0x197999, permisos: 'RE' },
    { desplazamiento: 0x1c0000, direccion: 0x1c0000, enArchivo: 0x4dbb0, enMemoria: 0x4dbb0, permisos: 'R' },
    { desplazamiento: 0x20eb98, direccion: 0x20eb98, enArchivo: 0x4af0, enMemoria: 0x121f8, permisos: 'RW' },
  ],
  relro: { direccion: 0x20eb98, tamano: 0x3468 },
};

/** Lo que se decide al ejecutar, y no al compilar. Todo lo demás se calcula a partir de esto. */
export interface Lanzamiento {
  /** Dónde empieza el ejecutable. */
  readonly programa: number;
  /** Desde dónde se buscan huecos hacia abajo. */
  readonly tope: number;
  readonly monton: number;
  readonly pila: readonly [desde: number, hasta: number];
}

/** El primero es con las direcciones fijas, con `setarch -R`. Los demás, ejecuciones seguidas al azar. */
export const LANZAMIENTOS: Readonly<Record<Forma, readonly [Lanzamiento, ...Lanzamiento[]]>> = {
  dinamico: [
    {
      programa: 0x555555554000,
      tope: 0x7ffff7fff000,
      monton: 0x555555559000,
      pila: [0x7ffffffde000, 0x7ffffffff000],
    },
    {
      programa: 0x626a23bf3000,
      tope: 0x7aab00ca2000,
      monton: 0x626a5290b000,
      pila: [0x7ffc530cd000, 0x7ffc530ee000],
    },
    {
      programa: 0x5d7a605bd000,
      tope: 0x709ab4ca6000,
      monton: 0x5d7a6d857000,
      pila: [0x7ffc52ae7000, 0x7ffc52b08000],
    },
    {
      programa: 0x5c5c5d7e7000,
      tope: 0x763340a3f000,
      monton: 0x5c5c6ffe0000,
      pila: [0x7ffe1365d000, 0x7ffe1367e000],
    },
    {
      programa: 0x61e2bce78000,
      tope: 0x7bdbca500000,
      monton: 0x61e2fbe49000,
      pila: [0x7ffd77466000, 0x7ffd77487000],
    },
    {
      programa: 0x5e8a66b0a000,
      tope: 0x7cf625ab9000,
      monton: 0x5e8a95584000,
      pila: [0x7fff53fac000, 0x7fff53fcd000],
    },
    {
      programa: 0x5d04941f3000,
      tope: 0x76895ba68000,
      monton: 0x5d0497f13000,
      pila: [0x7ffe87b42000, 0x7ffe87b63000],
    },
  ],
  'sin-relro': [
    {
      programa: 0x555555554000,
      tope: 0x7ffff7fff000,
      monton: 0x555555558000,
      pila: [0x7ffffffde000, 0x7ffffffff000],
    },
    {
      programa: 0x5b0e6b362000,
      tope: 0x78b646f82000,
      monton: 0x5b0ea3759000,
      pila: [0x7fffebe69000, 0x7fffebe8a000],
    },
    {
      programa: 0x5ed20eaac000,
      tope: 0x7c28864c5000,
      monton: 0x5ed212beb000,
      pila: [0x7fffb2c68000, 0x7fffb2c89000],
    },
    {
      programa: 0x59075628a000,
      tope: 0x736ec652a000,
      monton: 0x590773de4000,
      pila: [0x7ffee50fb000, 0x7ffee511c000],
    },
    {
      programa: 0x61aa9396d000,
      tope: 0x7bce76f24000,
      monton: 0x61aabb166000,
      pila: [0x7ffd05336000, 0x7ffd05357000],
    },
    {
      programa: 0x5862214fe000,
      tope: 0x767a29330000,
      monton: 0x58622ae61000,
      pila: [0x7fff84ccb000, 0x7fff84cec000],
    },
    {
      programa: 0x639c778b3000,
      tope: 0x77003bca7000,
      monton: 0x639ca111d000,
      pila: [0x7fffee2f5000, 0x7fffee316000],
    },
  ],
  estatico: [
    { programa: 0x400000, tope: 0x7ffff7fff000, monton: 0x4da000, pila: [0x7ffffffde000, 0x7ffffffff000] },
    { programa: 0x400000, tope: 0x7832e1b80000, monton: 0x120f0000, pila: [0x7fffe1887000, 0x7fffe18a8000] },
    { programa: 0x400000, tope: 0x7e32468e8000, monton: 0x112ca000, pila: [0x7ffe44da4000, 0x7ffe44dc5000] },
    { programa: 0x400000, tope: 0x77a625966000, monton: 0x109fb000, pila: [0x7ffdfc92f000, 0x7ffdfc950000] },
    { programa: 0x400000, tope: 0x7d1c3cc37000, monton: 0x3c830000, pila: [0x7fff4e837000, 0x7fff4e858000] },
    { programa: 0x400000, tope: 0x7afd57373000, monton: 0x3b4ef000, pila: [0x7ffc5e7c5000, 0x7ffc5e7e6000] },
    { programa: 0x400000, tope: 0x73549fcb4000, monton: 0x1fb4000, pila: [0x7ffcd7d77000, 0x7ffcd7d98000] },
  ],
};
