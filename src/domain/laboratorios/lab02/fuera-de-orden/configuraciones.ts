/** Los dos núcleos de serie: uno que cabe entero en la página y otro con las cifras publicadas de Zen 4. */
import { NIVELES_ZEN4 } from '../comun/cache.ts';
import type { ConfiguracionDeCache } from '../comun/cache.ts';
import type { ConfiguracionDeNucleo } from './tipos.ts';

export type Nucleo = Omit<ConfiguracionDeNucleo, 'programa'>;

/** Dieciséis líneas de 64 bytes en cuatro vías: lo bastante pequeña para verla entera. */
export const CACHE_PEQUENA: ConfiguracionDeCache = {
  niveles: [
    {
      nombre: 'L1',
      bytes: 1024,
      vias: 4,
      bytesPorLinea: 64,
      reemplazo: 'lru',
      escritura: 'diferida',
      reservaEnEscritura: true,
    },
  ],
  semilla: 1,
  clasificar: false,
};

/** Un núcleo de dos en dos, inventado para poder dibujarlo. Sus cifras son una ilustración. */
export const NUCLEO_PEQUENO: Nucleo = {
  anchura: 2,
  retiro: 2,
  demora: 0,
  bufer: 12,
  estaciones: { x: 6, f: 4 },
  cargas: 4,
  almacenamientos: 4,
  fisicos: { x: 44, f: 40 },
  puertos: [
    { nombre: 'Entero A', clases: ['entera', 'desplazamiento', 'division', 'bifurcacion', 'salto'] },
    { nombre: 'Entero B', clases: ['entera', 'desplazamiento', 'multiplicacion'] },
    { nombre: 'Memoria', clases: ['carga', 'almacenamiento'] },
    {
      nombre: 'Coma flotante',
      clases: ['flotante-suma', 'flotante-producto', 'flotante-division', 'flotante-sencilla'],
    },
  ],
  latencias: {
    entera: 1,
    desplazamiento: 1,
    multiplicacion: 3,
    division: 12,
    carga: 2,
    almacenamiento: 1,
    bifurcacion: 1,
    salto: 1,
    'flotante-suma': 3,
    'flotante-producto': 3,
    'flotante-division': 11,
    'flotante-sencilla': 1,
  },
  ocupa: { division: 12, 'flotante-division': 11 },
  enOrden: false,
  renombrado: true,
  prevision: 'acierta-siempre',
  cache: null,
  esperas: [2, 20],
  saltarEsperas: true,
};

/**
 * Un núcleo Zen 4, con lo que se ha publicado de él.
 *
 * - Busca hasta 9 por ciclo cuando ya las tiene descodificadas (AMD, «Software Optimization Guide for the
 *   AMD Zen4 Microarchitecture», 57647, pág. 26), renombra 6 (pág. 31), retira 8 y sigue hasta 320 (págs.
 *   33 y 34).
 * - Cuatro ALU: la 1 multiplica, la 0 divide y salta. Otra unidad solo para saltos y tres para calcular
 *   direcciones (págs. 32 y 33); como mucho tres accesos a la memoria por ciclo, dos de ellos escrituras
 *   (pág. 39). Dos tubos de coma flotante multiplican, y el segundo divide; otros dos suman (pág. 36).
 * - Por ciclo empiezan dos desplazamientos (Agner Fog, «Instruction tables», pág. 127, y medido). Según el
 *   modelo `znver4` de LLVM los hacen la ALU1 y la ALU2.
 * - 224 registros físicos enteros (pág. 34) y 192 de coma flotante (Agner Fog, «The microarchitecture of
 *   Intel, AMD, and VIA CPUs», pág. 249). Colas de 88 cargas y 64 almacenamientos (AMD, pág. 39).
 * - 64 sitios de espera de coma flotante (AMD, pág. 34). De los enteros la guía no dice el número: los 96
 *   son los del modelo `znver4` de LLVM 21.1.8, que se pueden ver con `llvm-mca -scheduler-stats`. Medido en
 *   la máquina, el núcleo se para entre 80 y 100 instrucciones que esperan el mismo dato.
 * - Latencias: AMD, págs. 17, 19, 33 y 47 a 50, y Agner Fog, «Instruction tables», págs. 125 a 142.
 * - Un salto mal previsto cuesta 13 ciclos en el caso corriente (AMD, pág. 21). Aquí salen de `demora`: dos
 *   ciclos los pone el modelo, entre que el salto acaba y vuelve a haber algo que renombrar.
 *
 * Lo que tarda la memoria no lo dice AMD, porque depende de la placa: `esperas` termina con una cifra
 * redonda y es una ilustración.
 */
export const NUCLEO_ZEN4: Nucleo = {
  anchura: 6,
  busca: 9,
  retiro: 8,
  demora: 11,
  bufer: 320,
  estaciones: { x: 96, f: 64 },
  cargas: 88,
  almacenamientos: 64,
  fisicos: { x: 224, f: 192 },
  puertos: [
    { nombre: 'ALU0', clases: ['entera', 'division', 'bifurcacion', 'salto'] },
    { nombre: 'ALU1', clases: ['entera', 'desplazamiento', 'multiplicacion'] },
    { nombre: 'ALU2', clases: ['entera', 'desplazamiento'] },
    { nombre: 'ALU3', clases: ['entera'] },
    { nombre: 'BRU1', clases: ['bifurcacion', 'salto'] },
    { nombre: 'AGU0', clases: ['carga', 'almacenamiento'] },
    { nombre: 'AGU1', clases: ['carga', 'almacenamiento'] },
    { nombre: 'AGU2', clases: ['carga'] },
    { nombre: 'FP0', clases: ['flotante-producto', 'flotante-sencilla'] },
    { nombre: 'FP1', clases: ['flotante-producto', 'flotante-division', 'flotante-sencilla'] },
    { nombre: 'FP2', clases: ['flotante-suma', 'flotante-sencilla'] },
    { nombre: 'FP3', clases: ['flotante-suma', 'flotante-sencilla'] },
  ],
  latencias: {
    entera: 1,
    desplazamiento: 1,
    multiplicacion: 3,
    division: 12,
    carga: 4,
    almacenamiento: 1,
    bifurcacion: 1,
    salto: 1,
    'flotante-suma': 3,
    'flotante-producto': 3,
    'flotante-division': 11,
    'flotante-sencilla': 1,
  },
  ocupa: { division: 6, 'flotante-division': 3 },
  enOrden: false,
  renombrado: true,
  prevision: 'acierta-siempre',
  cache: { niveles: NIVELES_ZEN4, semilla: 1, clasificar: false },
  esperas: [4, 14, 50, 500],
  extraDeFlotante: 3,
  saltarEsperas: true,
};
