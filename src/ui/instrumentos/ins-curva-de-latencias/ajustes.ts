/** Con qué se construye la máquina de la escena libre: el tamaño, las vías y los ciclos de cada caché, y la TLB. */
import { enCiclos, nombreDe, tamano } from '#dominio/instrumentos/ins-curva-de-latencias/motor.ts';
import type { Cache, Configuracion, Tlb } from '#dominio/instrumentos/ins-curva-de-latencias/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

type DeNumero = Extract<Ajuste<Configuracion>, { readonly clase: 'numero' }>;

/** Cada paso de la tira es el doble que el anterior. */
const DOBLES = { leer: Math.log2, poner: (doble: number): number => 2 ** doble };

interface Tira extends Pick<DeNumero, 'rotulo' | 'minimo' | 'maximo' | 'salto'> {
  readonly escribir: (valor: number) => string;
  readonly leer?: (valor: number) => number;
  readonly poner?: (valor: number) => number;
}

/** Una tira que cambia un número de una de las cachés. */
const deLaCache = (
  nivel: number,
  cual: keyof Cache,
  { rotulo, escribir, leer = Number, poner = Number, ...tira }: Tira,
): DeNumero => ({
  ...tira,
  clase: 'numero',
  id: `${cual}-${nivel}`,
  rotulo: `${rotulo} de la ${nombreDe(nivel)}`,
  escribir: (valor) => escribir(poner(valor)),
  leer: ({ caches }) => leer(caches[nivel]?.[cual] ?? 1),
  poner: (configuracion, valor) => ({
    ...configuracion,
    caches: configuracion.caches.map((cache, suyo) =>
      suyo === nivel ? { ...cache, [cual]: poner(valor) } : cache,
    ),
  }),
});

const VIAS = { rotulo: 'Vías', minimo: 0, maximo: 4, escribir: String, ...DOBLES };
const TERCERAS = [4096, 8192, 16_384];
const TLBS = [16, 72, 1024];

const conTercera = ({ caches, ...resto }: Configuracion, kib: number): Configuracion => ({
  ...resto,
  caches: [...caches.slice(0, 2), ...(kib === 0 ? [] : [{ kib, vias: 16, ciclos: 50 }])],
});

const tlbDe = (entradas: number): Tlb | null => (entradas === 0 ? null : { entradas, ciclos: 10 });

export const ajustes: readonly Ajuste<Configuracion>[] = [
  deLaCache(0, 'kib', { rotulo: 'Tamaño', minimo: 2, maximo: 8, escribir: tamano, ...DOBLES }),
  deLaCache(0, 'vias', VIAS),
  deLaCache(0, 'ciclos', { rotulo: 'Ciclos', minimo: 1, maximo: 20, escribir: enCiclos }),
  deLaCache(1, 'kib', { rotulo: 'Tamaño', minimo: 4, maximo: 13, escribir: tamano, ...DOBLES }),
  deLaCache(1, 'vias', VIAS),
  deLaCache(1, 'ciclos', { rotulo: 'Ciclos', minimo: 4, maximo: 399, salto: 5, escribir: enCiclos }),
  {
    clase: 'elegir',
    id: 'tercera',
    rotulo: 'Tercera caché',
    opciones: [
      { valor: '0', rotulo: 'No hay' },
      ...TERCERAS.map((kib) => ({ valor: String(kib), rotulo: tamano(kib) })),
    ],
    leer: ({ caches }) => String(caches[2]?.kib ?? 0),
    poner: (configuracion, valor) => conTercera(configuracion, Number(valor)),
  },
  {
    clase: 'elegir',
    id: 'tlb',
    rotulo: 'Traducciones que caben en la TLB',
    opciones: [
      { valor: '0', rotulo: 'No hay' },
      ...TLBS.map((entradas) => ({ valor: String(entradas), rotulo: String(entradas) })),
    ],
    leer: ({ tlb }) => String(tlb?.entradas ?? 0),
    poner: (configuracion, valor) => ({ ...configuracion, tlb: tlbDe(Number(valor)) }),
  },
  {
    clase: 'elegir',
    id: 'pagina',
    rotulo: 'Páginas',
    disponible: ({ tlb }) => tlb !== null,
    opciones: [
      { valor: '4', rotulo: 'De 4 KiB' },
      { valor: '2048', rotulo: 'De 2 MiB' },
    ],
    leer: ({ pagina }) => String(pagina),
    poner: (configuracion, valor) => ({ ...configuracion, pagina: valor === '4' ? 4 : 2048 }),
  },
];
