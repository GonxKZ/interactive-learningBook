/** Un kernel que lee varias veces lo mismo, con la L2 a la vista. En cada paso se leen cuatro mebibytes. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import {
  CAUDAL,
  HUECOS,
  leer,
  lecturasDe,
  MIB_POR_PARTE,
  microsegundos,
  partesDe,
  trozosDe,
  VACIA,
} from './lecturas.ts';
import type { Cache, Encargo, Lectura } from './lecturas.ts';

export type Configuracion = Encargo;

export interface Estado extends Encargo {
  readonly cache: Cache;
  /** Las partes que han salido de cada sitio. */
  readonly deLaL2: number;
  readonly deLaDram: number;
  /** La última. */
  readonly ultima: Lectura | null;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | (Lectura & {
      readonly tipo: 'lee';
      readonly pasada: number;
      /** Si con esta se empieza a dar otra vuelta, y qué trozo se está leyendo si está partido. */
      readonly empieza: boolean;
      readonly trozo: number | null;
      readonly piezas: readonly IdPieza[];
    })
  | { readonly tipo: 'acabado' };

export const hechas = ({ deLaL2, deLaDram }: Estado): number => deLaL2 + deLaDram;
export const quedan = (estado: Estado): readonly number[] => lecturasDe(estado).slice(hechas(estado));
export const tarda = ({ deLaL2, deLaDram }: Estado): number =>
  deLaL2 * microsegundos(true) + deLaDram * microsegundos(false);

/** En qué pasada y en qué trozo va una lectura, contando desde uno. */
function vaPor(estado: Estado, cual: number): { pasada: number; trozo: number; empieza: boolean } {
  let antes = 0;
  for (const [i, trozo] of trozosDe(estado).entries()) {
    const suyas = trozo.length * estado.pasadas;
    if (cual < antes + suyas)
      return {
        pasada: Math.floor((cual - antes) / trozo.length) + 1,
        trozo: i + 1,
        empieza: (cual - antes) % trozo.length === 0,
      };
    antes += suyas;
  }
  return { pasada: estado.pasadas, trozo: trozosDe(estado).length, empieza: false };
}

export const entero = escritor({ maximumFractionDigits: 0 });
export const idDeHueco = (hueco: number): IdPieza => `hueco-${String(hueco)}`;
export const idDeParte = (parte: number): IdPieza => `parte-${String(parte)}`;
/** «del 0 al 3», los mebibytes de una parte. */
const rango = (parte: number): string =>
  `${String(parte * MIB_POR_PARTE)} al ${String((parte + 1) * MIB_POR_PARTE - 1)}`;

const suyas = (cuantas: number): readonly number[] => Array.from({ length: cuantas }, (_, i) => i);
const piezas = (estado: Estado): readonly IdPieza[] => [
  ...suyas(HUECOS).map(idDeHueco),
  ...suyas(partesDe(estado)).map(idDeParte),
  'de-la-dram',
  'de-la-l2',
  'tarda',
];

type Dicho = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'>;

/** Cuántas partes distintas se han usado después de una. */
const deDespues = (cuantas: number): string =>
  cuantas === 0
    ? 'Es la última que se ha usado.'
    : cuantas === 1
      ? 'Después solo se ha usado otra.'
      : `Después se han usado otras ${String(cuantas)}.`;

function decirHueco({ cache }: Estado, hueco: number): Dicho {
  const parte = cache.huecos[hueco] ?? null;
  const turno = parte === null ? -1 : cache.usadas.indexOf(parte);
  return {
    nombre: `Hueco ${String(hueco + 1)} de la L2`,
    valor: parte === null ? 'vacío' : `la parte ${String(parte + 1)}`,
    explicacion:
      parte === null
        ? `Aquí caben ${String(MIB_POR_PARTE)} MiB.`
        : turno === 0 && cache.usadas.length === HUECOS
          ? 'Es la que hace más que no se usa. Si hace falta sitio, se va ella.'
          : deDespues(cache.usadas.length - 1 - turno),
  };
}

function decir(estado: Estado, id: IdPieza): Dicho | null {
  for (const hueco of suyas(HUECOS)) if (id === idDeHueco(hueco)) return decirHueco(estado, hueco);
  for (const parte of suyas(partesDe(estado)))
    if (id === idDeParte(parte)) {
      const dentro = estado.cache.huecos.includes(parte);
      return {
        nombre: `La parte ${String(parte + 1)}`,
        valor: dentro ? 'está en la L2' : 'solo en la DRAM',
        explicacion: `Son los mebibytes del ${rango(parte)}. ${dentro ? 'Si se vuelve a pedir ahora, no hay que ir a la DRAM.' : 'Para leerla hay que ir a la DRAM.'}`,
      };
    }
  const deUn = (dentro: boolean, cuantas: number): string =>
    `${numeroEscrito(cuantas * MIB_POR_PARTE)} MiB, a ${numeroEscrito(CAUDAL[dentro ? 'l2' : 'dram'])} GB/s`;
  switch (id) {
    case 'de-la-dram':
      return {
        nombre: 'Lo que ha venido de la DRAM',
        valor: deUn(false, estado.deLaDram),
        explicacion: 'La primera vez no hay más remedio. Las demás son las que se podrían evitar.',
      };
    case 'de-la-l2':
      return {
        nombre: 'Lo que ha salido de la L2',
        valor: deUn(true, estado.deLaL2),
        explicacion: 'Ya estaba dentro, de una lectura anterior.',
      };
    case 'tarda':
      return {
        nombre: 'Lo que se ha tardado',
        valor: `${entero(tarda(estado))} µs`,
        explicacion: 'Lo que ha venido de cada sitio, entre lo que da ese sitio.',
      };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const dicho = decir(estado, id);
  return dicho === null ? null : { id, padre: null, partes: [], relaciones: [], ...dicho };
}

function narrar(suceso: Suceso): string {
  if (suceso.tipo === 'acabado') return 'Ya no queda nada por leer.';
  const { parte, dentro, echa, empieza, pasada, trozo } = suceso;
  const donde = trozo === null ? '' : ` del trozo ${String(trozo)}`;
  const vuelta = empieza
    ? pasada === 1
      ? `Empieza la primera pasada${donde}. `
      : `Pasada ${String(pasada)}${donde}. `
    : '';
  if (dentro) return `${vuelta}La parte ${String(parte + 1)} sigue en la L2.`;
  return `${vuelta}La parte ${String(parte + 1)} no está y viene de la DRAM.${
    echa === null ? '' : ` Para hacerle sitio se va la ${String(echa + 1)}.`
  }`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-escalon-de-la-l2',
  iniciar: ({ mib, pasadas, partido }) => ({
    mib,
    pasadas,
    partido,
    cache: VACIA,
    deLaL2: 0,
    deLaDram: 0,
    ultima: null,
  }),
  reducir: (antes) => {
    const [parte] = quedan(antes);
    if (parte === undefined) return { estado: antes, sucesos: [{ tipo: 'acabado' }] };
    const [cache, ultima] = leer(antes.cache, parte);
    const estado = {
      ...antes,
      cache,
      ultima,
      deLaL2: antes.deLaL2 + (ultima.dentro ? 1 : 0),
      deLaDram: antes.deLaDram + (ultima.dentro ? 0 : 1),
    };
    const { pasada, trozo, empieza } = vaPor(antes, hechas(antes));
    return {
      estado,
      sucesos: [
        {
          tipo: 'lee',
          ...ultima,
          pasada,
          empieza,
          trozo: trozosDe(antes).length > 1 ? trozo : null,
          piezas: piezas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id))),
        },
      ],
    };
  },
  siguiente: (estado) => (quedan(estado).length === 0 ? null : { tipo: 'seguir' }),
  describir: (_, estado) => {
    const [parte] = quedan(estado);
    return parte === undefined ? 'Ya ha acabado' : `Se lee la parte ${String(parte + 1)}`;
  },
  narrar: (suceso) => ({ texto: narrar(suceso), ...('piezas' in suceso && { piezas: suceso.piezas }) }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'en la L2 no hay nada repetido, y lo último que se ha leído está dentro',
      seCumple: ({ cache, ultima }) => {
        const dentro = cache.huecos.filter((parte) => parte !== null);
        return (
          new Set(dentro).size === dentro.length &&
          dentro.length === cache.usadas.length &&
          (ultima === null || cache.usadas.at(-1) === ultima.parte)
        );
      },
    },
    {
      nombre: 'lo que ha salido de la L2 y lo que ha venido de la DRAM es todo lo leído',
      seCumple: (estado) => hechas(estado) + quedan(estado).length === partesDe(estado) * estado.pasadas,
    },
  ],
};
