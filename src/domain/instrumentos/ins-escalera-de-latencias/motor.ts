/**
 * Lo que tarda una lectura en las dos máquinas del capítulo, con una cadena cada vez más larga. Cada paso sube un peldaño,
 * y el último las compara.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';

export const MAQUINAS = ['cpu', 'gpu'] as const;
export type Maquina = (typeof MAQUINAS)[number];

interface Lectura {
  /** De dónde salen los datos con esa cadena. */
  readonly sitio: string;
  /** Medido con los programas del capítulo. */
  readonly ns: number;
}
export interface Peldano extends Readonly<Record<Maquina, Lectura>> {
  readonly cadena: string;
}
export const PELDANOS: readonly Peldano[] = [
  { cadena: '16 KiB', cpu: { sitio: 'L1', ns: 1.4 }, gpu: { sitio: 'L1', ns: 16 } },
  { cadena: '1 MiB', cpu: { sitio: 'L2', ns: 8.1 }, gpu: { sitio: 'L2', ns: 110 } },
  { cadena: '256 MiB', cpu: { sitio: 'DRAM', ns: 112 }, gpu: { sitio: 'DRAM', ns: 261 } },
];
const LA_MAS_CORTA = Math.min(...PELDANOS.map(({ cpu }) => cpu.ns));

export interface Configuracion {
  /** Escribir los tiempos como si la lectura más corta durara un segundo. */
  readonly enSegundos: boolean;
}

export interface Estado extends Configuracion {
  readonly subidos: number;
  readonly comparadas: boolean;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso = { readonly piezas: readonly IdPieza[] } & (
  | { readonly tipo: 'sube'; readonly peldano: number }
  | { readonly tipo: 'compara' }
  | { readonly tipo: 'acabado' }
);

const redondo = escritor({ maximumSignificantDigits: 2 });
const conMinutos = (segundos: number): string => {
  const [minutos, sobran] = [Math.floor(segundos / 60), segundos % 60];
  return [
    ...(minutos > 0 ? [`${String(minutos)} min`] : []),
    ...(sobran > 0 || minutos === 0 ? [`${String(sobran)} s`] : []),
  ].join(' ');
};
/** Lo que duraría un segundo si la lectura más corta durase uno, en nanosegundos de los de verdad. */
export const SEGUNDO = LA_MAS_CORTA;
export const tiempoEscrito = (ns: number, { enSegundos }: Configuracion): string =>
  enSegundos ? conMinutos(Math.round(ns / LA_MAS_CORTA)) : `${numeroEscrito(ns)} ns`;

/** Lo mismo en corto, para escribirlo en un peldaño. */
export const enElPeldano = (ns: number, { enSegundos }: Configuracion): string =>
  enSegundos ? `${String(Math.round(ns / LA_MAS_CORTA))} s` : `${numeroEscrito(ns)} ns`;

/** Cuántas veces más tarda la GPU en ese peldaño. */
export const vecesEn = ({ cpu, gpu }: Peldano): number => gpu.ns / cpu.ns;
/** Cuántas veces más tarda el peldaño de arriba que el de abajo. */
export const deAbajoArriba = (maquina: Maquina): number => {
  const suyos = PELDANOS.map((peldano) => peldano[maquina].ns);
  return Math.max(...suyos) / Math.min(...suyos);
};
/** Lo que tarda una máquina en un peldaño al que ya se ha subido. */
export const medidoEn = ({ subidos }: Estado, maquina: Maquina, cual: number): number =>
  cual < subidos ? (PELDANOS[cual]?.[maquina].ns ?? 0) : 0;
export const vecesEscritas = (veces: number): string => redondo(veces);

/** El peldaño de la CPU que queda más cerca de uno de la GPU, contando en veces. */
export function elMasCercano(ns: number): number {
  const lejos = PELDANOS.map(({ cpu }) => Math.abs(Math.log(cpu.ns / ns)));
  return lejos.indexOf(Math.min(...lejos));
}

export const idDePeldano = (maquina: Maquina, cual: number): IdPieza => `${maquina}-${String(cual)}`;
export const idDeCarrera = (maquina: Maquina): IdPieza => `lee-${maquina}`;
const nombreDe = { cpu: 'La CPU', gpu: 'La GPU' } as const;

const piezas = ({ subidos }: Estado): readonly IdPieza[] =>
  MAQUINAS.flatMap((maquina) => [
    maquina,
    ...Array.from({ length: subidos }, (_, cual) => idDePeldano(maquina, cual)),
    idDeCarrera(maquina),
  ]);

type Dicho = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> & Partial<Pick<PiezaViva, 'relaciones'>>;

function decirPeldano(estado: Estado, maquina: Maquina, cual: number): Dicho | null {
  const peldano = PELDANOS[cual];
  if (peldano === undefined) return null;
  const { sitio, ns } = peldano[maquina];
  const suyo = elMasCercano(ns);
  const seIgualan =
    estado.comparadas && maquina === 'gpu' && Math.abs(Math.log(medidoEn(estado, 'cpu', suyo) / ns)) < 0.1;
  return {
    nombre: `${nombreDe[maquina]}, con ${peldano.cadena}`,
    valor: `${sitio}, ${tiempoEscrito(ns, estado)}`,
    explicacion:
      maquina === 'cpu' && sitio === 'L2'
        ? 'La L2 de cada núcleo mide un mega, justo lo que la cadena. Un trozo se le sale y hay que traerlo de la L3.'
        : sitio === 'DRAM'
          ? 'No cabe en ninguna caché, y cada casilla se trae de la memoria.'
          : `La cadena cabe entera en la ${sitio}.`,
    relaciones: seIgualan
      ? [{ tipo: 'equivale', hacia: idDePeldano('cpu', suyo), explicacion: 'Tardan casi lo mismo.' }]
      : [],
  };
}

function decirCarrera(estado: Estado, maquina: Maquina): Dicho {
  const ultimo = PELDANOS[estado.subidos - 1];
  const nombre = `${nombreDe[maquina]}, leyendo`;
  if (ultimo === undefined) return { nombre, valor: 'sin empezar', explicacion: 'Falta elegir la cadena.' };
  const rato = tiempoEscrito(ultimo.gpu.ns, estado);
  return {
    nombre,
    valor:
      maquina === 'gpu'
        ? `una casilla en ${rato}`
        : `${numeroEscrito(Math.floor(vecesEn(ultimo)))} casillas y parte de otra en ${rato}`,
    explicacion:
      'Hasta que no llega una casilla no se sabe cuál es la siguiente, así que van una detrás de otra. No se puede pedir ninguna antes.',
  };
}

function decir(estado: Estado, id: IdPieza): Dicho | null {
  for (const maquina of MAQUINAS) {
    if (id === idDeCarrera(maquina)) return decirCarrera(estado, maquina);
    if (id === maquina)
      return {
        nombre: nombreDe[maquina],
        valor: estado.comparadas
          ? `en la memoria tarda ${vecesEscritas(deAbajoArriba(maquina))} veces más`
          : 'sin comparar',
        explicacion:
          'Se compara lo que tarda en traer algo de la memoria con lo que tarda en traerlo de su caché más cercana. Cuanto más alta es la escalera, más se pierde al salirse de la caché.',
      };
    for (const cual of PELDANOS.keys())
      if (id === idDePeldano(maquina, cual)) return decirPeldano(estado, maquina, cual);
  }
  return null;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (!piezas(estado).includes(id)) return null;
  const dicho = decir(estado, id);
  return dicho === null ? null : { id, padre: null, partes: [], relaciones: [], ...dicho };
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'sube': {
      const peldano = PELDANOS[suceso.peldano];
      if (peldano === undefined) return '';
      const { cadena, cpu, gpu } = peldano;
      return `Con una cadena de ${cadena}, la CPU tarda ${numeroEscrito(cpu.ns)} ns por casilla y la GPU, ${numeroEscrito(gpu.ns)}. Son ${vecesEscritas(vecesEn(peldano))} veces más.`;
    }
    case 'compara':
      return `De la caché más cercana a la memoria, la CPU tarda ${vecesEscritas(deAbajoArriba('cpu'))} veces más. La GPU, ${vecesEscritas(deAbajoArriba('gpu'))}.`;
    case 'acabado':
      return 'Ya están los tres peldaños de cada una.';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-escalera-de-latencias',
  iniciar: ({ enSegundos }) => ({ enSegundos, subidos: 0, comparadas: false }),
  reducir: (antes) => {
    if (antes.comparadas) return { estado: antes, sucesos: [{ tipo: 'acabado', piezas: [] }] };
    const sube = antes.subidos < PELDANOS.length;
    const estado = sube ? { ...antes, subidos: antes.subidos + 1 } : { ...antes, comparadas: true };
    const cambian = piezas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
    return {
      estado,
      sucesos: [
        sube
          ? { tipo: 'sube', peldano: antes.subidos, piezas: cambian }
          : { tipo: 'compara', piezas: cambian },
      ],
    };
  },
  siguiente: ({ comparadas }) => (comparadas ? null : { tipo: 'seguir' }),
  describir: (_, { subidos, comparadas }) =>
    comparadas
      ? 'Ya ha acabado'
      : subidos < PELDANOS.length
        ? `Siguen una cadena de ${PELDANOS[subidos]?.cadena ?? ''}`
        : 'Se comparan las dos',
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'solo se comparan cuando se han medido los tres peldaños',
      seCumple: ({ subidos, comparadas }) => !comparadas || subidos === PELDANOS.length,
    },
  ],
};
