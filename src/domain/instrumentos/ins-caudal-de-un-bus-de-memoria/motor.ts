/**
 * Un bus de memoria, con sus cables y los bits que pasan por cada uno. De un paso a otro corre un nanosegundo, o se ponen el
 * doble de cables.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import { caudalDe, MEMORIAS, parecidaA } from './memorias.ts';

export interface Configuracion {
  readonly modo: 'corre' | 'dobla';
  readonly cables: number;
  /** Por cada cable, en un nanosegundo. */
  readonly bits: number;
}

export interface Estado extends Configuracion {
  /** Lo que lleva corriendo. */
  readonly ns: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso = { readonly piezas: readonly IdPieza[] } & (
  | { readonly tipo: 'pasa'; readonly ns: number; readonly bits: number; readonly bytes: number }
  | { readonly tipo: 'dobla'; readonly cables: number; readonly caudal: number }
  | { readonly tipo: 'acabado' }
);

/** Lo que se deja correr, y lo que hay que alcanzar poniendo cables. */
export const NANOSEGUNDOS = 8;
export const META = MEMORIAS.mi300x;

export const caudal = ({ cables, bits }: Estado): number => caudalDe(cables, bits);
export const llegados = (estado: Estado): number => caudal(estado) * estado.ns;
export const pasados = ({ bits, ns }: Estado): number => bits * ns;

export const conDosCifras = escritor({ maximumSignificantDigits: 2 });
/** Con dos, los cables por los bits no dan los bytes que pone al lado. */
export const conTresCifras = escritor({ maximumSignificantDigits: 3 });
export const entero = escritor({ maximumFractionDigits: 0 });

const seAcabo = (estado: Estado): boolean =>
  estado.modo === 'corre' ? estado.ns >= NANOSEGUNDOS : caudal(estado) > META.gigabytes;

const piezas = ({ modo }: Estado): readonly IdPieza[] => [
  'bus',
  'velocidad',
  'caudal',
  modo === 'corre' ? 'llegado' : 'meta',
];

type Dicho = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'>;
function decir(estado: Estado, id: IdPieza): Dicho | null {
  const { cables, bits, ns } = estado;
  const da = caudal(estado);
  switch (id) {
    case 'bus':
      return {
        nombre: 'Los cables',
        valor: `${numeroEscrito(cables)}, con ${conTresCifras(pasados(estado))} bits cada uno`,
        explicacion:
          'De ancho, los cables. De alto, los bits que han pasado por cada uno. Lo que ocupa el dibujo es todo lo que ha llegado.',
      };
    case 'velocidad':
      return {
        nombre: 'Por un cable',
        valor: `${conTresCifras(bits)} bits en un nanosegundo`,
        explicacion: `Son ${conTresCifras(bits * 1000)} millones de bits por segundo.`,
      };
    case 'caudal': {
      const { nombre, gigabytes } = parecidaA(da);
      return {
        nombre: 'Por todos a la vez',
        valor: `${entero(da)} GB/s`,
        explicacion: `Se multiplican los cables por los bits y se divide entre ocho. ${
          Math.abs(gigabytes / da - 1) < 0.02
            ? `Es lo que da una ${nombre}.`
            : `De las de la tabla, la que más se parece es una ${nombre}, con ${numeroEscrito(gigabytes)}.`
        }`,
      };
    }
    case 'llegado':
      return {
        nombre: 'Lo que ha llegado',
        valor: `${entero(llegados(estado))} bytes`,
        explicacion:
          ns === 0
            ? 'Todavía no ha corrido el tiempo.'
            : `En ${String(ns)} ${ns === 1 ? 'nanosegundo' : 'nanosegundos'}. Un gigabyte por segundo es un byte en cada nanosegundo.`,
      };
    case 'meta':
      return {
        nombre: `Lo que da una ${META.nombre}`,
        valor:
          da > META.gigabytes
            ? `${numeroEscrito(META.gigabytes)} GB/s, pasados`
            : `${numeroEscrito(META.gigabytes)} GB/s, faltan ${entero(META.gigabytes - da)}`,
        explicacion: `Tiene ${numeroEscrito(META.cables)} cables, y por cada uno pasa ${conDosCifras(bits / ((META.gigabytes * 8) / META.cables))} veces menos.`,
      };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (!piezas(estado).includes(id)) return null;
  const dicho = decir(estado, id);
  return dicho === null ? null : { id, padre: null, partes: [], relaciones: [], ...dicho };
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'pasa':
      return suceso.ns === 1
        ? `En un nanosegundo pasan ${conTresCifras(suceso.bits)} bits por cada cable, y entre todos traen ${entero(suceso.bytes)} bytes.`
        : `Pasan otros ${conTresCifras(suceso.bits)} por cada cable. Ya son ${entero(suceso.bytes)} bytes.`;
    case 'dobla':
      return `Con ${numeroEscrito(suceso.cables)} cables igual de rápidos son ${entero(suceso.caudal)} GB/s.${
        suceso.caudal > META.gigabytes
          ? ` Ya pasa de los ${numeroEscrito(META.gigabytes)} de la ${META.nombre}.`
          : ''
      }`;
    case 'acabado':
      return 'Ya ha acabado.';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-caudal-de-un-bus-de-memoria',
  // Poniendo cables se compara lo que traen todos en los mismos ocho nanosegundos.
  iniciar: ({ modo, cables, bits }) => ({ modo, cables, bits, ns: modo === 'corre' ? 0 : NANOSEGUNDOS }),
  reducir: (antes) => {
    if (seAcabo(antes)) return { estado: antes, sucesos: [{ tipo: 'acabado', piezas: [] }] };
    const corre = antes.modo === 'corre';
    const estado = corre ? { ...antes, ns: antes.ns + 1 } : { ...antes, cables: antes.cables * 2 };
    const cambian = piezas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
    return {
      estado,
      sucesos: [
        corre
          ? { tipo: 'pasa', ns: estado.ns, bits: estado.bits, bytes: llegados(estado), piezas: cambian }
          : { tipo: 'dobla', cables: estado.cables, caudal: caudal(estado), piezas: cambian },
      ],
    };
  },
  siguiente: (estado) => (seAcabo(estado) ? null : { tipo: 'seguir' }),
  describir: (_, estado) => {
    if (seAcabo(estado)) return 'Ya ha acabado';
    return estado.modo === 'corre'
      ? 'Corre un nanosegundo'
      : `Se ponen ${numeroEscrito(estado.cables * 2)} cables`;
  },
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'corren entre cero y ocho nanosegundos',
      seCumple: ({ ns }) => Number.isInteger(ns) && ns >= 0 && ns <= NANOSEGUNDOS,
    },
    {
      nombre: 'no se ponen más cables en cuanto se pasa de la meta',
      seCumple: ({ modo, cables, bits }) => modo !== 'dobla' || caudalDe(cables / 2, bits) <= META.gigabytes,
    },
  ],
};
