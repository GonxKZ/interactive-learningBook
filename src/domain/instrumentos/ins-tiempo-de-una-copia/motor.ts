/** Unos datos que van a la GPU en una copia o en varias, y en qué se va el tiempo. En cada paso se hace una. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import { ENLACE, FIJO, llevando, unaCopia } from './copias.ts';
import type { Encargo } from './copias.ts';

export type Configuracion = Encargo;

export interface Estado extends Encargo {
  readonly hechas: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | {
      readonly tipo: 'copia';
      readonly cual: number;
      readonly bytes: number;
      readonly tarda: number;
      readonly acaba: boolean;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'acabado' };

const conDosCifras = escritor({ maximumSignificantDigits: 2 });
const conTresCifras = escritor({ maximumSignificantDigits: 3 });
export const enTiempo = (us: number): string =>
  us >= 999.5 ? `${conTresCifras(us / 1000)} ms` : `${conTresCifras(us)} µs`;
export function enBytes(bytes: number): string {
  if (bytes >= 2 ** 20) return `${numeroEscrito(bytes / 2 ** 20)} MiB`;
  return bytes >= 1024 ? `${numeroEscrito(bytes / 1024)} KiB` : `${numeroEscrito(bytes)} bytes`;
}

export const llegados = ({ bytes, copias, hechas }: Estado): number => (bytes / copias) * hechas;
export const pasado = (estado: Estado): number => estado.hechas * unaCopia(estado);
/** La parte del tiempo en la que el enlace lleva datos, de cada cien. */
export const lleno = (estado: Estado): number => (100 * llevando(estado)) / unaCopia(estado);
export const llenoEscrito = (estado: Estado): string => `${conDosCifras(lleno(estado))} %`;
/** Lo que da el enlace contando las esperas, en GB/s. */
export const daDeMedia = (estado: Estado): number =>
  estado.hechas === 0 ? 0 : llegados(estado) / pasado(estado) / 1000;

const piezas: readonly IdPieza[] = ['ordenes', 'datos', 'llegado', 'tarda', 'lleno', 'media'];

function decir(estado: Estado, id: IdPieza): Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> | null {
  const { hechas, copias, bytes } = estado;
  const nada = hechas === 0;
  switch (id) {
    case 'ordenes':
      return {
        nombre: 'Dar la orden y enterarse',
        valor: nada ? 'nada todavía' : enTiempo(hechas * FIJO),
        explicacion: `La CPU la pide, la GPU la recoge y la CPU se entera de que ha acabado. Son ${String(FIJO)} microsegundos en cada copia, lleve lo que lleve.`,
      };
    case 'datos':
      return {
        nombre: 'Llevar los datos',
        valor: nada ? 'nada todavía' : enTiempo(hechas * llevando(estado)),
        explicacion: `Con el enlace lleno pasan ${numeroEscrito(ENLACE / 1000)} GB en cada segundo.`,
      };
    case 'llegado':
      return {
        nombre: 'Lo que ha llegado',
        valor: `${nada ? 'nada' : enBytes(llegados(estado))} de ${enBytes(bytes)}`,
        explicacion: `Van en ${copias === 1 ? 'una sola copia' : `${String(copias)} copias de ${enBytes(bytes / copias)}`}.`,
      };
    case 'tarda':
      return {
        nombre: 'Lo que se ha tardado',
        valor: nada ? 'nada todavía' : enTiempo(pasado(estado)),
        explicacion: `Cada copia tarda ${enTiempo(unaCopia(estado))}.`,
      };
    case 'lleno':
      return {
        nombre: 'Cuánto tiempo va lleno el enlace',
        valor: nada ? 'sin usar' : llenoEscrito(estado),
        explicacion: 'El resto está esperando a que se pida la siguiente.',
      };
    case 'media':
      return {
        nombre: 'Lo que da contando las esperas',
        valor: nada ? 'sin usar' : `${conDosCifras(daDeMedia(estado))} GB/s`,
        explicacion: 'Lo que ha llegado, entre todo lo que se ha tardado.',
      };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const dicho = decir(estado, id);
  return dicho === null ? null : { id, padre: null, partes: [], relaciones: [], ...dicho };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tiempo-de-una-copia',
  iniciar: ({ bytes, copias }) => ({ bytes, copias, hechas: 0 }),
  reducir: (antes) => {
    if (antes.hechas >= antes.copias) return { estado: antes, sucesos: [{ tipo: 'acabado' }] };
    const estado = { ...antes, hechas: antes.hechas + 1 };
    return {
      estado,
      sucesos: [
        {
          tipo: 'copia',
          cual: estado.hechas,
          bytes: estado.bytes / estado.copias,
          tarda: unaCopia(estado),
          acaba: estado.hechas === estado.copias,
          piezas: piezas.filter((id) => haCambiado(examinar(antes, id), examinar(estado, id))),
        },
      ],
    };
  },
  siguiente: ({ hechas, copias }) => (hechas >= copias ? null : { tipo: 'seguir' }),
  describir: (_, estado) =>
    estado.hechas >= estado.copias
      ? 'Ya ha llegado todo'
      : `Se copian ${enBytes(estado.bytes / estado.copias)}`,
  narrar: (suceso) => {
    if (suceso.tipo === 'acabado') return { texto: 'Ya ha llegado todo.' };
    const { cual, bytes, tarda, acaba } = suceso;
    const fin = acaba ? ' Ya ha llegado todo.' : '';
    return {
      texto:
        cual === 1
          ? `La primera copia lleva ${enBytes(bytes)} y tarda ${enTiempo(tarda)}. De ellos, ${enTiempo(FIJO)} son de dar la orden.${fin}`
          : `Con la copia ${String(cual)} han llegado ${enBytes(cual * bytes)} y han pasado ${enTiempo(cual * tarda)}.${fin}`,
      piezas: suceso.piezas,
    };
  },
  piezas: () => piezas,
  examinar,
  invariantes: [
    {
      nombre: 'no se hacen más copias de las que hay, ni llega más de lo que se ha mandado',
      seCumple: (estado) =>
        Number.isInteger(estado.hechas) &&
        estado.hechas >= 0 &&
        estado.hechas <= estado.copias &&
        llegados(estado) <= estado.bytes,
    },
  ],
};
